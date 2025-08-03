from flask import render_template, request, jsonify, redirect, url_for
from app import app, db
from models import User, Challenge, Vulnerability, WorkSession, Earning, Achievement
from datetime import datetime, date, timezone, timedelta
import requests
import logging

def get_or_create_user():
    """Get or create the default user"""
    user = User.query.first()
    if not user:
        user = User()
        user.name = "Cybersec Hacker"
        user.email = "hacker@cybersec.com"
        db.session.add(user)
        db.session.commit()
    return user

def get_cairo_time():
    """Get current Cairo time from worldtimeapi.org"""
    try:
        response = requests.get('http://worldtimeapi.org/api/timezone/Africa/Cairo', timeout=5)
        if response.status_code == 200:
            data = response.json()
            return datetime.fromisoformat(data['datetime'].replace('Z', '+00:00'))
        else:
            logging.warning("Failed to get Cairo time from API, using UTC")
            return datetime.now(timezone.utc)
    except Exception as e:
        logging.error(f"Error getting Cairo time: {e}")
        return datetime.now(timezone.utc)

def calculate_xp_for_action(action_type, **kwargs):
    """Calculate XP for different actions"""
    xp_values = {
        'vuln_logged': 50,
        'earning_logged': 30,
        'work_session': 10,  # per 10 minutes
        'challenge_completed': 200,
        'daily_goal_met': 100
    }
    
    if action_type == 'work_session':
        minutes = kwargs.get('minutes', 0)
        return (minutes // 10) * xp_values['work_session']
    
    return xp_values.get(action_type, 0)

def check_and_award_achievements(user, action_type, **kwargs):
    """Check and award achievements based on actions"""
    achievements_awarded = []
    
    # Night Hacker achievement (work after midnight)
    if action_type == 'work_session' and kwargs.get('is_night_work', False):
        if not Achievement.query.filter_by(user_id=user.id, name='Night Hacker').first():
            achievement = Achievement()
            achievement.user_id = user.id
            achievement.name = 'Night Hacker'
            achievement.description = 'Worked after midnight'
            achievement.icon = '🌙'
            db.session.add(achievement)
            achievements_awarded.append(achievement)
    
    # Bug Slayer achievement (hit vuln goal)
    if action_type == 'vuln_goal_reached':
        if not Achievement.query.filter_by(user_id=user.id, name='Bug Slayer').first():
            achievement = Achievement()
            achievement.user_id = user.id
            achievement.name = 'Bug Slayer'
            achievement.description = 'Reached vulnerability goal'
            achievement.icon = '🐛'
            db.session.add(achievement)
            achievements_awarded.append(achievement)
    
    # Daily Grinder achievement (log X minutes per day)
    if action_type == 'daily_minutes_reached':
        minutes = kwargs.get('minutes', 0)
        if minutes >= 480:  # 8 hours
            if not Achievement.query.filter_by(user_id=user.id, name='Daily Grinder').first():
                achievement = Achievement()
                achievement.user_id = user.id
                achievement.name = 'Daily Grinder'
                achievement.description = 'Worked 8+ hours in a day'
                achievement.icon = '⚡'
                db.session.add(achievement)
                achievements_awarded.append(achievement)
    
    return achievements_awarded

@app.route('/')
def index():
    return redirect(url_for('dashboard'))

@app.route('/dashboard')
def dashboard():
    user = get_or_create_user()
    challenges = Challenge.query.filter_by(user_id=user.id).order_by(Challenge.created_at.desc()).all()
    
    # Get today's stats
    today = date.today()
    today_sessions = WorkSession.query.join(Challenge).filter(
        Challenge.user_id == user.id,
        WorkSession.date == today
    ).all()
    
    today_minutes = sum(session.total_minutes for session in today_sessions)
    today_earnings = db.session.query(db.func.sum(Earning.amount)).join(Challenge).filter(
        Challenge.user_id == user.id,
        Earning.date == today
    ).scalar() or 0
    
    today_vulns = Vulnerability.query.join(Challenge).filter(
        Challenge.user_id == user.id,
        db.func.date(Vulnerability.created_at) == today
    ).count()
    
    return render_template('dashboard.html', 
                         user=user, 
                         challenges=challenges,
                         today_minutes=today_minutes,
                         today_earnings=today_earnings,
                         today_vulns=today_vulns)

@app.route('/challenge/<int:challenge_id>')
def challenge_detail(challenge_id):
    user = get_or_create_user()
    challenge = Challenge.query.filter_by(id=challenge_id, user_id=user.id).first_or_404()
    
    # Get challenge stats
    total_vulns = Vulnerability.query.filter_by(challenge_id=challenge.id).count()
    total_earnings = db.session.query(db.func.sum(Earning.amount)).filter_by(challenge_id=challenge.id).scalar() or 0
    total_minutes = db.session.query(db.func.sum(WorkSession.total_minutes)).filter_by(challenge_id=challenge.id).scalar() or 0
    
    return render_template('challenge.html', 
                         user=user, 
                         challenge=challenge,
                         total_vulns=total_vulns,
                         total_earnings=total_earnings,
                         total_minutes=total_minutes)

@app.route('/vulnerabilities')
def vulnerabilities():
    user = get_or_create_user()
    challenge_id = request.args.get('challenge_id', type=int)
    
    if challenge_id:
        vulns = Vulnerability.query.join(Challenge).filter(
            Challenge.user_id == user.id,
            Vulnerability.challenge_id == challenge_id
        ).order_by(Vulnerability.created_at.desc()).all()
    else:
        vulns = Vulnerability.query.join(Challenge).filter(
            Challenge.user_id == user.id
        ).order_by(Vulnerability.created_at.desc()).all()
    
    challenges = Challenge.query.filter_by(user_id=user.id).all()
    
    return render_template('vulnerabilities.html', 
                         user=user, 
                         vulnerabilities=vulns,
                         challenges=challenges,
                         selected_challenge_id=challenge_id)

@app.route('/earnings')
def earnings():
    user = get_or_create_user()
    challenge_id = request.args.get('challenge_id', type=int)
    
    if challenge_id:
        earnings_list = Earning.query.join(Challenge).filter(
            Challenge.user_id == user.id,
            Earning.challenge_id == challenge_id
        ).order_by(Earning.date.desc()).all()
    else:
        earnings_list = Earning.query.join(Challenge).filter(
            Challenge.user_id == user.id
        ).order_by(Earning.date.desc()).all()
    
    challenges = Challenge.query.filter_by(user_id=user.id).all()
    
    return render_template('earnings.html', 
                         user=user, 
                         earnings=earnings_list,
                         challenges=challenges,
                         selected_challenge_id=challenge_id)

@app.route('/analytics')
def analytics():
    user = get_or_create_user()
    challenges = Challenge.query.filter_by(user_id=user.id).all()
    achievements = Achievement.query.filter_by(user_id=user.id).order_by(Achievement.earned_at.desc()).all()
    
    return render_template('analytics.html', 
                         user=user, 
                         challenges=challenges,
                         achievements=achievements)

# API Routes
@app.route('/api/challenges', methods=['POST'])
def create_challenge():
    user = get_or_create_user()
    data = request.get_json()
    
    try:
        cairo_time = get_cairo_time()
        challenge = Challenge()
        challenge.user_id = user.id
        challenge.title = data['title']
        challenge.description = data.get('description', '')
        challenge.duration_days = int(data['duration_days'])
        challenge.money_goal = float(data.get('money_goal', 0))
        challenge.vuln_goal = int(data.get('vuln_goal', 0))
        challenge.start_time_utc = cairo_time
        db.session.add(challenge)
        db.session.commit()
        
        return jsonify({'success': True, 'id': challenge.id})
    except Exception as e:
        logging.error(f"Error creating challenge: {e}")
        return jsonify({'success': False, 'error': str(e)}), 400

@app.route('/api/challenges/<int:challenge_id>', methods=['PUT'])
def update_challenge(challenge_id):
    user = get_or_create_user()
    challenge = Challenge.query.filter_by(id=challenge_id, user_id=user.id).first_or_404()
    data = request.get_json()
    
    try:
        challenge.title = data['title']
        challenge.description = data.get('description', '')
        challenge.duration_days = int(data['duration_days'])
        challenge.money_goal = float(data.get('money_goal', 0))
        challenge.vuln_goal = int(data.get('vuln_goal', 0))
        challenge.status = data.get('status', challenge.status)
        
        db.session.commit()
        return jsonify({'success': True})
    except Exception as e:
        logging.error(f"Error updating challenge: {e}")
        return jsonify({'success': False, 'error': str(e)}), 400

@app.route('/api/challenges/<int:challenge_id>', methods=['DELETE'])
def delete_challenge(challenge_id):
    user = get_or_create_user()
    challenge = Challenge.query.filter_by(id=challenge_id, user_id=user.id).first_or_404()
    
    try:
        db.session.delete(challenge)
        db.session.commit()
        return jsonify({'success': True})
    except Exception as e:
        logging.error(f"Error deleting challenge: {e}")
        return jsonify({'success': False, 'error': str(e)}), 400

@app.route('/api/vulnerabilities', methods=['POST'])
def create_vulnerability():
    user = get_or_create_user()
    data = request.get_json()
    
    try:
        # Verify challenge belongs to user
        challenge = Challenge.query.filter_by(id=data['challenge_id'], user_id=user.id).first_or_404()
        
        vuln = Vulnerability()
        vuln.challenge_id = challenge.id
        vuln.title = data['title']
        vuln.severity = data['severity']
        vuln.company = data.get('company', '')
        vuln.bounty = float(data.get('bounty', 0))
        vuln.report = data.get('report', '')
        db.session.add(vuln)
        
        # Award XP
        xp = calculate_xp_for_action('vuln_logged')
        user.xp += xp
        user.level = (user.xp // 100) + 1
        
        # Check achievements
        total_vulns = Vulnerability.query.filter_by(challenge_id=challenge.id).count() + 1
        if challenge.vuln_goal > 0 and total_vulns >= challenge.vuln_goal:
            check_and_award_achievements(user, 'vuln_goal_reached')
        
        db.session.commit()
        return jsonify({'success': True, 'id': vuln.id, 'xp_gained': xp})
    except Exception as e:
        logging.error(f"Error creating vulnerability: {e}")
        return jsonify({'success': False, 'error': str(e)}), 400

@app.route('/api/vulnerabilities/<int:vuln_id>', methods=['PUT'])
def update_vulnerability(vuln_id):
    user = get_or_create_user()
    vuln = Vulnerability.query.join(Challenge).filter(
        Vulnerability.id == vuln_id,
        Challenge.user_id == user.id
    ).first_or_404()
    data = request.get_json()
    
    try:
        vuln.title = data['title']
        vuln.severity = data['severity']
        vuln.company = data.get('company', '')
        vuln.bounty = float(data.get('bounty', 0))
        vuln.report = data.get('report', '')
        
        db.session.commit()
        return jsonify({'success': True})
    except Exception as e:
        logging.error(f"Error updating vulnerability: {e}")
        return jsonify({'success': False, 'error': str(e)}), 400

@app.route('/api/vulnerabilities/<int:vuln_id>', methods=['DELETE'])
def delete_vulnerability(vuln_id):
    user = get_or_create_user()
    vuln = Vulnerability.query.join(Challenge).filter(
        Vulnerability.id == vuln_id,
        Challenge.user_id == user.id
    ).first_or_404()
    
    try:
        db.session.delete(vuln)
        db.session.commit()
        return jsonify({'success': True})
    except Exception as e:
        logging.error(f"Error deleting vulnerability: {e}")
        return jsonify({'success': False, 'error': str(e)}), 400

@app.route('/api/earnings', methods=['POST'])
def create_earning():
    user = get_or_create_user()
    data = request.get_json()
    
    try:
        # Verify challenge belongs to user
        challenge = Challenge.query.filter_by(id=data['challenge_id'], user_id=user.id).first_or_404()
        
        earning = Earning()
        earning.challenge_id = challenge.id
        earning.title = data['title']
        earning.amount = float(data['amount'])
        earning.company = data.get('company', '')
        earning.date = datetime.strptime(data['date'], '%Y-%m-%d').date()
        db.session.add(earning)
        
        # Award XP
        xp = calculate_xp_for_action('earning_logged')
        user.xp += xp
        user.level = (user.xp // 100) + 1
        
        db.session.commit()
        return jsonify({'success': True, 'id': earning.id, 'xp_gained': xp})
    except Exception as e:
        logging.error(f"Error creating earning: {e}")
        return jsonify({'success': False, 'error': str(e)}), 400

@app.route('/api/earnings/<int:earning_id>', methods=['PUT'])
def update_earning(earning_id):
    user = get_or_create_user()
    earning = Earning.query.join(Challenge).filter(
        Earning.id == earning_id,
        Challenge.user_id == user.id
    ).first_or_404()
    data = request.get_json()
    
    try:
        earning.title = data['title']
        earning.amount = float(data['amount'])
        earning.company = data.get('company', '')
        earning.date = datetime.strptime(data['date'], '%Y-%m-%d').date()
        
        db.session.commit()
        return jsonify({'success': True})
    except Exception as e:
        logging.error(f"Error updating earning: {e}")
        return jsonify({'success': False, 'error': str(e)}), 400

@app.route('/api/earnings/<int:earning_id>', methods=['DELETE'])
def delete_earning(earning_id):
    user = get_or_create_user()
    earning = Earning.query.join(Challenge).filter(
        Earning.id == earning_id,
        Challenge.user_id == user.id
    ).first_or_404()
    
    try:
        db.session.delete(earning)
        db.session.commit()
        return jsonify({'success': True})
    except Exception as e:
        logging.error(f"Error deleting earning: {e}")
        return jsonify({'success': False, 'error': str(e)}), 400

@app.route('/api/work-session/track', methods=['POST'])
def track_work_session():
    user = get_or_create_user()
    data = request.get_json()
    challenge_id = data['challenge_id']
    
    try:
        # Verify challenge belongs to user
        challenge = Challenge.query.filter_by(id=challenge_id, user_id=user.id).first_or_404()
        
        today = date.today()
        session = WorkSession.query.filter_by(
            challenge_id=challenge.id,
            date=today
        ).first()
        
        if not session:
            session = WorkSession()
            session.challenge_id = challenge.id
            session.date = today
            session.total_minutes = 0
            session.is_tracking = True
            db.session.add(session)
        else:
            session.is_tracking = True
        
        session.last_activity_time = datetime.now(timezone.utc)
        db.session.commit()
        
        return jsonify({'success': True, 'session_id': session.id})
    except Exception as e:
        logging.error(f"Error tracking work session: {e}")
        return jsonify({'success': False, 'error': str(e)}), 400

@app.route('/api/work-session/update', methods=['POST'])
def update_work_session():
    user = get_or_create_user()
    data = request.get_json()
    challenge_id = data['challenge_id']
    minutes_to_add = data.get('minutes', 2)
    
    try:
        # Verify challenge belongs to user
        challenge = Challenge.query.filter_by(id=challenge_id, user_id=user.id).first_or_404()
        
        today = date.today()
        session = WorkSession.query.filter_by(
            challenge_id=challenge.id,
            date=today
        ).first()
        
        if session and session.is_tracking:
            session.total_minutes += minutes_to_add
            session.last_activity_time = datetime.now(timezone.utc)
            
            # Award XP for work session
            xp = calculate_xp_for_action('work_session', minutes=minutes_to_add)
            user.xp += xp
            user.level = (user.xp // 100) + 1
            
            # Check for night hacker achievement (after midnight)
            cairo_time = get_cairo_time()
            if cairo_time.hour >= 0 and cairo_time.hour < 6:
                check_and_award_achievements(user, 'work_session', is_night_work=True)
            
            # Check for daily grinder achievement
            if session.total_minutes >= 480:  # 8 hours
                check_and_award_achievements(user, 'daily_minutes_reached', minutes=session.total_minutes)
            
            db.session.commit()
            return jsonify({'success': True, 'total_minutes': session.total_minutes, 'xp_gained': xp})
        
        return jsonify({'success': False, 'error': 'No active tracking session'})
    except Exception as e:
        logging.error(f"Error updating work session: {e}")
        return jsonify({'success': False, 'error': str(e)}), 400

@app.route('/api/work-session/stop', methods=['POST'])
def stop_work_session():
    user = get_or_create_user()
    data = request.get_json()
    challenge_id = data['challenge_id']
    
    try:
        # Verify challenge belongs to user
        challenge = Challenge.query.filter_by(id=challenge_id, user_id=user.id).first_or_404()
        
        today = date.today()
        session = WorkSession.query.filter_by(
            challenge_id=challenge.id,
            date=today
        ).first()
        
        if session:
            session.is_tracking = False
            db.session.commit()
            return jsonify({'success': True, 'total_minutes': session.total_minutes})
        
        return jsonify({'success': False, 'error': 'No session found'})
    except Exception as e:
        logging.error(f"Error stopping work session: {e}")
        return jsonify({'success': False, 'error': str(e)}), 400

@app.route('/api/analytics/data')
def get_analytics_data():
    user = get_or_create_user()
    
    try:
        # Get vulnerability data by severity
        vuln_data = db.session.query(
            Vulnerability.severity,
            db.func.count(Vulnerability.id).label('count'),
            db.func.sum(Vulnerability.bounty).label('total_bounty')
        ).join(Challenge).filter(Challenge.user_id == user.id).group_by(Vulnerability.severity).all()
        
        # Get daily work session data for the last 30 days
        thirty_days_ago = date.today() - timedelta(days=30)
        work_data = db.session.query(
            WorkSession.date,
            db.func.sum(WorkSession.total_minutes).label('total_minutes')
        ).join(Challenge).filter(
            Challenge.user_id == user.id,
            WorkSession.date >= thirty_days_ago
        ).group_by(WorkSession.date).all()
        
        # Get earnings data for the last 30 days
        earnings_data = db.session.query(
            Earning.date,
            db.func.sum(Earning.amount).label('total_amount')
        ).join(Challenge).filter(
            Challenge.user_id == user.id,
            Earning.date >= thirty_days_ago
        ).group_by(Earning.date).all()
        
        return jsonify({
            'vulnerabilities': [{'severity': row.severity, 'count': row.count, 'bounty': float(row.total_bounty or 0)} for row in vuln_data],
            'work_sessions': [{'date': row.date.isoformat(), 'minutes': row.total_minutes} for row in work_data],
            'earnings': [{'date': row.date.isoformat(), 'amount': float(row.total_amount)} for row in earnings_data]
        })
    except Exception as e:
        logging.error(f"Error getting analytics data: {e}")
        return jsonify({'error': str(e)}), 400

@app.route('/api/time/cairo')
def get_cairo_time_api():
    try:
        cairo_time = get_cairo_time()
        return jsonify({
            'datetime': cairo_time.isoformat(),
            'timezone': 'Africa/Cairo'
        })
    except Exception as e:
        logging.error(f"Error getting Cairo time: {e}")
        return jsonify({'error': str(e)}), 400
