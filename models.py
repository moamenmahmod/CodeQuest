from app import db
from datetime import datetime, timezone
from sqlalchemy import func

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False, default="Cybersec Hacker")
    email = db.Column(db.String(120), unique=True, nullable=True)
    xp = db.Column(db.Integer, default=0)
    level = db.Column(db.Integer, default=1)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    
    # Relationships
    challenges = db.relationship('Challenge', backref='user', lazy=True, cascade='all, delete-orphan')
    achievements = db.relationship('Achievement', backref='user', lazy=True, cascade='all, delete-orphan')

class Challenge(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    duration_days = db.Column(db.Integer, nullable=False)
    money_goal = db.Column(db.Float, default=0.0)
    vuln_goal = db.Column(db.Integer, default=0)
    start_time_utc = db.Column(db.DateTime, nullable=False)
    status = db.Column(db.Enum('Active', 'Paused', 'Completed', name='challenge_status'), default='Active')
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    
    # Relationships
    vulnerabilities = db.relationship('Vulnerability', backref='challenge', lazy=True, cascade='all, delete-orphan')
    work_sessions = db.relationship('WorkSession', backref='challenge', lazy=True, cascade='all, delete-orphan')
    earnings = db.relationship('Earning', backref='challenge', lazy=True, cascade='all, delete-orphan')

class Vulnerability(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    challenge_id = db.Column(db.Integer, db.ForeignKey('challenge.id'), nullable=False)
    title = db.Column(db.String(200), nullable=False)
    severity = db.Column(db.Enum('Critical', 'High', 'Medium', 'Low', name='vuln_severity'), nullable=False)
    company = db.Column(db.String(100))
    bounty = db.Column(db.Float, default=0.0)
    report = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

class WorkSession(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    challenge_id = db.Column(db.Integer, db.ForeignKey('challenge.id'), nullable=False)
    date = db.Column(db.Date, nullable=False)
    total_minutes = db.Column(db.Integer, default=0)
    last_activity_time = db.Column(db.DateTime)
    is_tracking = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

class Earning(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    challenge_id = db.Column(db.Integer, db.ForeignKey('challenge.id'), nullable=False)
    title = db.Column(db.String(200), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    company = db.Column(db.String(100))
    date = db.Column(db.Date, nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

class Achievement(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.String(200))
    icon = db.Column(db.String(50), default='🏆')
    earned_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
