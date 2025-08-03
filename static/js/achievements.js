// Achievements System JavaScript
class AchievementSystem {
    constructor() {
        this.achievements = {
            'Night Hacker': {
                icon: '🌙',
                description: 'Worked after midnight',
                condition: 'work_night'
            },
            'Bug Slayer': {
                icon: '🐛',
                description: 'Reached vulnerability goal',
                condition: 'vuln_goal'
            },
            'Daily Grinder': {
                icon: '⚡',
                description: 'Worked 8+ hours in a day',
                condition: 'daily_hours'
            },
            'Money Maker': {
                icon: '💰',
                description: 'Earned $1000+ in a challenge',
                condition: 'earnings_milestone'
            },
            'Streak Master': {
                icon: '🔥',
                description: 'Worked 7 days in a row',
                condition: 'work_streak'
            },
            'Critical Hunter': {
                icon: '💥',
                description: 'Found 5 critical vulnerabilities',
                condition: 'critical_vulns'
            },
            'Time Lord': {
                icon: '⏰',
                description: 'Logged 100+ hours total',
                condition: 'total_hours'
            },
            'Bounty Hunter': {
                icon: '🎯',
                description: 'Earned from 10 different companies',
                condition: 'company_diversity'
            }
        };
        
        this.init();
    }

    init() {
        this.setupAchievementChecks();
        this.loadUserAchievements();
    }

    setupAchievementChecks() {
        // Check achievements periodically
        setInterval(() => {
            this.checkAllAchievements();
        }, 60000); // Check every minute
    }

    async loadUserAchievements() {
        try {
            // Load achievements from the server or local storage
            const achievementElements = document.querySelectorAll('.achievement-badge');
            achievementElements.forEach(element => {
                const name = element.dataset.achievement;
                if (this.achievements[name]) {
                    element.innerHTML = `
                        <span class="achievement-icon">${this.achievements[name].icon}</span>
                        <span class="achievement-name">${name}</span>
                    `;
                }
            });
        } catch (error) {
            console.error('Error loading achievements:', error);
        }
    }

    async checkAllAchievements() {
        try {
            const response = await fetch('/api/analytics/data');
            const data = await response.json();
            
            this.checkWorkAchievements(data.work_sessions);
            this.checkVulnerabilityAchievements(data.vulnerabilities);
            this.checkEarningsAchievements(data.earnings);
            
        } catch (error) {
            console.error('Error checking achievements:', error);
        }
    }

    checkWorkAchievements(workSessions) {
        // Check Daily Grinder (8+ hours in a day)
        const todayMinutes = workSessions
            .filter(session => session.date === new Date().toISOString().split('T')[0])
            .reduce((total, session) => total + session.minutes, 0);
            
        if (todayMinutes >= 480) {
            this.awardAchievement('Daily Grinder');
        }

        // Check Time Lord (100+ hours total)
        const totalMinutes = workSessions.reduce((total, session) => total + session.minutes, 0);
        if (totalMinutes >= 6000) { // 100 hours
            this.awardAchievement('Time Lord');
        }

        // Check Streak Master (7 days in a row)
        const streak = this.calculateWorkStreak(workSessions);
        if (streak >= 7) {
            this.awardAchievement('Streak Master');
        }
    }

    checkVulnerabilityAchievements(vulnerabilities) {
        // Check Critical Hunter (5 critical vulnerabilities)
        const criticalCount = vulnerabilities.filter(v => v.severity === 'Critical').length;
        if (criticalCount >= 5) {
            this.awardAchievement('Critical Hunter');
        }
    }

    checkEarningsAchievements(earnings) {
        // Check Money Maker ($1000+ in earnings)
        const totalEarnings = earnings.reduce((total, earning) => total + earning.amount, 0);
        if (totalEarnings >= 1000) {
            this.awardAchievement('Money Maker');
        }

        // Check Bounty Hunter (10 different companies)
        const uniqueCompanies = new Set();
        earnings.forEach(earning => {
            if (earning.company) {
                uniqueCompanies.add(earning.company);
            }
        });
        
        if (uniqueCompanies.size >= 10) {
            this.awardAchievement('Bounty Hunter');
        }
    }

    calculateWorkStreak(workSessions) {
        const sessionDates = workSessions
            .filter(session => session.minutes > 0)
            .map(session => new Date(session.date))
            .sort((a, b) => b - a);

        if (sessionDates.length === 0) return 0;

        let streak = 1;
        let currentDate = sessionDates[0];

        for (let i = 1; i < sessionDates.length; i++) {
            const prevDate = sessionDates[i];
            const dayDiff = Math.floor((currentDate - prevDate) / (1000 * 60 * 60 * 24));
            
            if (dayDiff === 1) {
                streak++;
                currentDate = prevDate;
            } else {
                break;
            }
        }

        return streak;
    }

    async awardAchievement(achievementName) {
        // Check if already awarded
        const existingBadge = document.querySelector(`[data-achievement="${achievementName}"]`);
        if (existingBadge) return;

        try {
            // Award achievement on server
            const response = await fetch('/api/achievements/award', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: achievementName
                })
            });

            if (response.ok) {
                this.showAchievementNotification(achievementName);
                this.addAchievementBadge(achievementName);
            }
        } catch (error) {
            console.error('Error awarding achievement:', error);
        }
    }

    showAchievementNotification(achievementName) {
        const achievement = this.achievements[achievementName];
        if (!achievement) return;

        // Create achievement popup
        const popup = document.createElement('div');
        popup.className = 'achievement-popup';
        popup.innerHTML = `
            <div class="achievement-popup-content">
                <div class="achievement-popup-icon">${achievement.icon}</div>
                <div class="achievement-popup-text">
                    <h3>Achievement Unlocked!</h3>
                    <p><strong>${achievementName}</strong></p>
                    <p class="achievement-popup-desc">${achievement.description}</p>
                </div>
            </div>
        `;

        popup.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, rgba(139, 92, 246, 0.9), rgba(168, 85, 247, 0.9));
            backdrop-filter: blur(10px);
            border: 2px solid rgba(139, 92, 246, 0.5);
            border-radius: 16px;
            padding: 1.5rem;
            color: white;
            font-family: 'Source Code Pro', monospace;
            z-index: 10000;
            transform: translateX(100%);
            transition: transform 0.5s ease;
            max-width: 300px;
            box-shadow: 0 0 30px rgba(139, 92, 246, 0.6);
        `;

        document.body.appendChild(popup);

        // Animate in
        setTimeout(() => {
            popup.style.transform = 'translateX(0)';
        }, 100);

        // Play achievement sound effect (if available)
        this.playAchievementSound();

        // Add glitch effect to page
        document.body.classList.add('glitch-effect');
        setTimeout(() => {
            document.body.classList.remove('glitch-effect');
        }, 300);

        // Remove popup after 5 seconds
        setTimeout(() => {
            popup.style.transform = 'translateX(100%)';
            setTimeout(() => popup.remove(), 500);
        }, 5000);

        // Add click to dismiss
        popup.addEventListener('click', () => {
            popup.style.transform = 'translateX(100%)';
            setTimeout(() => popup.remove(), 500);
        });
    }

    addAchievementBadge(achievementName) {
        const achievement = this.achievements[achievementName];
        if (!achievement) return;

        const achievementsContainer = document.querySelector('.achievements-container');
        if (!achievementsContainer) return;

        const badge = document.createElement('div');
        badge.className = 'achievement-badge fade-in-up';
        badge.dataset.achievement = achievementName;
        badge.innerHTML = `
            <span class="achievement-icon">${achievement.icon}</span>
            <span class="achievement-name">${achievementName}</span>
        `;

        achievementsContainer.appendChild(badge);
    }

    playAchievementSound() {
        // Create a simple beep sound using Web Audio API
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);

            oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
            oscillator.frequency.setValueAtTime(1000, audioContext.currentTime + 0.1);
            oscillator.frequency.setValueAtTime(1200, audioContext.currentTime + 0.2);

            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.3);
        } catch (error) {
            console.log('Audio not available:', error);
        }
    }

    getAchievementProgress() {
        // Return progress towards various achievements
        return {
            'Daily Grinder': this.getDailyHoursProgress(),
            'Time Lord': this.getTotalHoursProgress(),
            'Streak Master': this.getStreakProgress(),
            'Critical Hunter': this.getCriticalVulnsProgress(),
            'Money Maker': this.getEarningsProgress(),
            'Bounty Hunter': this.getCompanyDiversityProgress()
        };
    }

    getDailyHoursProgress() {
        // Return today's work hours / 8
        const todayElement = document.querySelector('[data-today-minutes]');
        if (todayElement) {
            const minutes = parseInt(todayElement.dataset.todayMinutes) || 0;
            return Math.min(minutes / 480, 1) * 100;
        }
        return 0;
    }

    getTotalHoursProgress() {
        // Return total hours / 100
        const totalElement = document.querySelector('[data-total-minutes]');
        if (totalElement) {
            const minutes = parseInt(totalElement.dataset.totalMinutes) || 0;
            return Math.min(minutes / 6000, 1) * 100;
        }
        return 0;
    }

    getStreakProgress() {
        // This would need to be calculated from work session data
        return 0;
    }

    getCriticalVulnsProgress() {
        const criticalElement = document.querySelector('[data-critical-vulns]');
        if (criticalElement) {
            const count = parseInt(criticalElement.dataset.criticalVulns) || 0;
            return Math.min(count / 5, 1) * 100;
        }
        return 0;
    }

    getEarningsProgress() {
        const earningsElement = document.querySelector('[data-total-earnings]');
        if (earningsElement) {
            const earnings = parseFloat(earningsElement.dataset.totalEarnings) || 0;
            return Math.min(earnings / 1000, 1) * 100;
        }
        return 0;
    }

    getCompanyDiversityProgress() {
        const companiesElement = document.querySelector('[data-unique-companies]');
        if (companiesElement) {
            const count = parseInt(companiesElement.dataset.uniqueCompanies) || 0;
            return Math.min(count / 10, 1) * 100;
        }
        return 0;
    }
}

// Initialize achievement system
document.addEventListener('DOMContentLoaded', () => {
    window.achievementSystem = new AchievementSystem();
});

// Add CSS for achievement popup
const achievementStyle = document.createElement('style');
achievementStyle.textContent = `
    .achievement-popup-content {
        display: flex;
        align-items: center;
        gap: 1rem;
    }
    
    .achievement-popup-icon {
        font-size: 2rem;
        flex-shrink: 0;
    }
    
    .achievement-popup-text h3 {
        margin: 0 0 0.5rem 0;
        font-family: 'Orbitron', monospace;
        font-size: 1.1rem;
        color: #fbbf24;
    }
    
    .achievement-popup-text p {
        margin: 0.25rem 0;
        font-size: 0.9rem;
    }
    
    .achievement-popup-desc {
        opacity: 0.8;
        font-size: 0.8rem !important;
    }
`;
document.head.appendChild(achievementStyle);
