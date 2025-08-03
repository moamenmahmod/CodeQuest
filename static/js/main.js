// Main Application JavaScript
class CyberSecTracker {
    constructor() {
        this.currentChallenge = null;
        this.activityDetected = false;
        this.trackingInterval = null;
        this.activityInterval = null;
        this.countdownInterval = null;
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.initializeActivityTracking();
        this.startCountdownTimers();
        this.loadUserStats();
        
        // Initialize tooltips and animations
        this.initializeAnimations();
    }

    setupEventListeners() {
        // Activity detection
        document.addEventListener('mousemove', () => this.recordActivity());
        document.addEventListener('keypress', () => this.recordActivity());
        document.addEventListener('click', () => this.recordActivity());
        document.addEventListener('scroll', () => this.recordActivity());

        // Form submissions
        document.addEventListener('submit', (e) => this.handleFormSubmit(e));
        
        // Button clicks
        document.addEventListener('click', (e) => {
            if (e.target.matches('.btn-track')) {
                this.toggleTracking(e);
            } else if (e.target.matches('.btn-edit')) {
                this.openEditModal(e);
            } else if (e.target.matches('.btn-delete')) {
                this.confirmDelete(e);
            }
        });

        // Real-time updates
        setInterval(() => this.updateCountdowns(), 1000);
    }

    recordActivity() {
        this.activityDetected = true;
        this.updateActivityIndicator(true);
    }

    initializeActivityTracking() {
        // Check activity every 2 minutes
        this.activityInterval = setInterval(() => {
            if (this.currentChallenge && this.isTracking()) {
                if (this.activityDetected) {
                    this.logWorkTime(2); // Log 2 minutes
                    this.showActivityFeedback('✅ 2 minutes logged');
                } else {
                    this.showActivityFeedback('⏸️ No activity detected');
                }
                this.activityDetected = false;
                this.updateActivityIndicator(false);
            }
        }, 120000); // 2 minutes
    }

    async logWorkTime(minutes) {
        if (!this.currentChallenge) return;

        try {
            const response = await fetch('/api/work-session/update', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    challenge_id: this.currentChallenge,
                    minutes: minutes
                })
            });

            const data = await response.json();
            if (data.success) {
                this.updateWorkDisplay(data.total_minutes);
                if (data.xp_gained > 0) {
                    this.showXPGain(data.xp_gained);
                    this.updateUserLevel();
                }
            }
        } catch (error) {
            console.error('Error logging work time:', error);
        }
    }

    async toggleTracking(e) {
        const challengeId = e.target.dataset.challengeId;
        const isCurrentlyTracking = this.isTracking();

        try {
            let endpoint = isCurrentlyTracking ? '/api/work-session/stop' : '/api/work-session/track';
            
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    challenge_id: challengeId
                })
            });

            const data = await response.json();
            if (data.success) {
                if (isCurrentlyTracking) {
                    this.stopTracking();
                } else {
                    this.startTracking(challengeId);
                }
                this.updateTrackingButton(e.target, !isCurrentlyTracking);
            }
        } catch (error) {
            console.error('Error toggling tracking:', error);
            this.showToast('Error updating tracking status', 'error');
        }
    }

    startTracking(challengeId) {
        this.currentChallenge = challengeId;
        this.showToast('🎯 Work tracking started!', 'success');
        this.updateActivityIndicator(false);
    }

    stopTracking() {
        this.currentChallenge = null;
        this.showToast('⏸️ Work tracking stopped', 'info');
        this.updateActivityIndicator(false);
    }

    isTracking() {
        return this.currentChallenge !== null;
    }

    updateTrackingButton(button, isTracking) {
        if (isTracking) {
            button.textContent = '⏸️ Stop Tracking';
            button.classList.remove('btn-primary');
            button.classList.add('btn-secondary');
        } else {
            button.textContent = '▶️ Start Tracking';
            button.classList.remove('btn-secondary');
            button.classList.add('btn-primary');
        }
    }

    updateActivityIndicator(active) {
        const indicator = document.querySelector('.activity-indicator');
        if (indicator) {
            indicator.classList.toggle('active', active);
        }
    }

    updateWorkDisplay(totalMinutes) {
        const displays = document.querySelectorAll('.work-time-display');
        displays.forEach(display => {
            const hours = Math.floor(totalMinutes / 60);
            const minutes = totalMinutes % 60;
            display.textContent = `${hours}h ${minutes}m`;
        });
    }

    showActivityFeedback(message) {
        const feedback = document.querySelector('.activity-feedback');
        if (feedback) {
            feedback.textContent = message;
            feedback.classList.add('fade-in-up');
            setTimeout(() => {
                feedback.classList.remove('fade-in-up');
            }, 1000);
        }
    }

    startCountdownTimers() {
        this.countdownInterval = setInterval(() => {
            this.updateCountdowns();
        }, 1000);
    }

    async updateCountdowns() {
        try {
            const response = await fetch('/api/time/cairo');
            const data = await response.json();
            const currentTime = new Date(data.datetime);
            
            // Update challenge countdowns
            document.querySelectorAll('.countdown-timer').forEach(timer => {
                const endTime = new Date(timer.dataset.endTime);
                const timeLeft = endTime - currentTime;
                
                if (timeLeft > 0) {
                    const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
                    const hours = Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                    const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
                    const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);
                    
                    timer.innerHTML = `
                        <div class="countdown-unit">
                            <span class="countdown-number">${days}</span>
                            <span class="countdown-label">Days</span>
                        </div>
                        <div class="countdown-unit">
                            <span class="countdown-number">${hours}</span>
                            <span class="countdown-label">Hours</span>
                        </div>
                        <div class="countdown-unit">
                            <span class="countdown-number">${minutes}</span>
                            <span class="countdown-label">Min</span>
                        </div>
                        <div class="countdown-unit">
                            <span class="countdown-number">${seconds}</span>
                            <span class="countdown-label">Sec</span>
                        </div>
                    `;
                } else {
                    timer.innerHTML = '<div class="countdown-expired">⏰ Challenge Completed!</div>';
                }
            });

            // Update daily countdown (reset at midnight Cairo time)
            this.updateDailyCountdown(currentTime);
            
        } catch (error) {
            console.error('Error updating countdowns:', error);
        }
    }

    updateDailyCountdown(currentTime) {
        const dailyTimer = document.querySelector('.daily-countdown');
        if (!dailyTimer) return;

        const tomorrow = new Date(currentTime);
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);
        
        const timeUntilMidnight = tomorrow - currentTime;
        
        const hours = Math.floor(timeUntilMidnight / (1000 * 60 * 60));
        const minutes = Math.floor((timeUntilMidnight % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((timeUntilMidnight % (1000 * 60)) / 1000);
        
        dailyTimer.innerHTML = `
            <div class="countdown-unit">
                <span class="countdown-number">${hours}</span>
                <span class="countdown-label">Hours</span>
            </div>
            <div class="countdown-unit">
                <span class="countdown-number">${minutes}</span>
                <span class="countdown-label">Min</span>
            </div>
            <div class="countdown-unit">
                <span class="countdown-number">${seconds}</span>
                <span class="countdown-label">Sec</span>
            </div>
        `;
    }

    async handleFormSubmit(e) {
        const form = e.target;
        
        if (form.matches('.challenge-form')) {
            e.preventDefault();
            await this.handleChallengeForm(form);
        } else if (form.matches('.vulnerability-form')) {
            e.preventDefault();
            await this.handleVulnerabilityForm(form);
        } else if (form.matches('.earning-form')) {
            e.preventDefault();
            await this.handleEarningForm(form);
        }
    }

    async handleChallengeForm(form) {
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        
        const isEdit = form.dataset.challengeId;
        const url = isEdit ? `/api/challenges/${form.dataset.challengeId}` : '/api/challenges';
        const method = isEdit ? 'PUT' : 'POST';

        try {
            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();
            if (result.success) {
                this.showToast('🎯 Challenge saved successfully!', 'success');
                setTimeout(() => window.location.reload(), 1000);
            } else {
                this.showToast('Error saving challenge: ' + result.error, 'error');
            }
        } catch (error) {
            console.error('Error saving challenge:', error);
            this.showToast('Error saving challenge', 'error');
        }
    }

    async handleVulnerabilityForm(form) {
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        
        const isEdit = form.dataset.vulnId;
        const url = isEdit ? `/api/vulnerabilities/${form.dataset.vulnId}` : '/api/vulnerabilities';
        const method = isEdit ? 'PUT' : 'POST';

        try {
            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();
            if (result.success) {
                this.showToast('🐛 Vulnerability logged successfully!', 'success');
                if (result.xp_gained) {
                    this.showXPGain(result.xp_gained);
                }
                setTimeout(() => window.location.reload(), 1000);
            } else {
                this.showToast('Error saving vulnerability: ' + result.error, 'error');
            }
        } catch (error) {
            console.error('Error saving vulnerability:', error);
            this.showToast('Error saving vulnerability', 'error');
        }
    }

    async handleEarningForm(form) {
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        
        const isEdit = form.dataset.earningId;
        const url = isEdit ? `/api/earnings/${form.dataset.earningId}` : '/api/earnings';
        const method = isEdit ? 'PUT' : 'POST';

        try {
            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();
            if (result.success) {
                this.showToast('💰 Earning logged successfully!', 'success');
                if (result.xp_gained) {
                    this.showXPGain(result.xp_gained);
                }
                setTimeout(() => window.location.reload(), 1000);
            } else {
                this.showToast('Error saving earning: ' + result.error, 'error');
            }
        } catch (error) {
            console.error('Error saving earning:', error);
            this.showToast('Error saving earning', 'error');
        }
    }

    openEditModal(e) {
        const type = e.target.dataset.type;
        const id = e.target.dataset.id;
        
        // This would open a SweetAlert2 modal for editing
        this.showEditModal(type, id);
    }

    async confirmDelete(e) {
        const type = e.target.dataset.type;
        const id = e.target.dataset.id;
        
        const result = await Swal.fire({
            title: 'Are you sure?',
            text: `This will permanently delete this ${type}`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Yes, delete it!',
            background: '#1a1a2e',
            color: '#ffffff'
        });

        if (result.isConfirmed) {
            await this.deleteItem(type, id);
        }
    }

    async deleteItem(type, id) {
        const endpoints = {
            challenge: `/api/challenges/${id}`,
            vulnerability: `/api/vulnerabilities/${id}`,
            earning: `/api/earnings/${id}`
        };

        try {
            const response = await fetch(endpoints[type], {
                method: 'DELETE'
            });

            const result = await response.json();
            if (result.success) {
                this.showToast(`✅ ${type} deleted successfully!`, 'success');
                setTimeout(() => window.location.reload(), 1000);
            } else {
                this.showToast(`Error deleting ${type}: ${result.error}`, 'error');
            }
        } catch (error) {
            console.error(`Error deleting ${type}:`, error);
            this.showToast(`Error deleting ${type}`, 'error');
        }
    }

    showEditModal(type, id) {
        // Implementation would use SweetAlert2 for editing forms
        Swal.fire({
            title: `Edit ${type}`,
            html: `<p>Edit modal for ${type} with ID: ${id}</p>`,
            background: '#1a1a2e',
            color: '#ffffff'
        });
    }

    showXPGain(xp) {
        const xpDisplay = document.createElement('div');
        xpDisplay.className = 'xp-gain-popup';
        xpDisplay.innerHTML = `<span class="xp-text">+${xp} XP</span>`;
        xpDisplay.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: linear-gradient(135deg, #fbbf24, #f59e0b);
            color: white;
            padding: 1rem 2rem;
            border-radius: 25px;
            font-weight: bold;
            font-size: 1.2rem;
            z-index: 1000;
            animation: xpPopup 2s ease-out forwards;
        `;

        document.body.appendChild(xpDisplay);
        setTimeout(() => xpDisplay.remove(), 2000);
    }

    async updateUserLevel() {
        // Update user level display
        try {
            const response = await fetch('/api/user/stats');
            const data = await response.json();
            
            const levelDisplays = document.querySelectorAll('.level-display');
            levelDisplays.forEach(display => {
                display.textContent = `Level ${data.level}`;
            });

            const xpBars = document.querySelectorAll('.xp-fill');
            const xpProgress = (data.xp % 100) / 100 * 100;
            xpBars.forEach(bar => {
                bar.style.width = `${xpProgress}%`;
            });
            
        } catch (error) {
            console.error('Error updating user level:', error);
        }
    }

    async loadUserStats() {
        // Load and display user statistics
        try {
            const levelDisplays = document.querySelectorAll('.level-display');
            const xpBars = document.querySelectorAll('.xp-fill');
            
            // For now, get from data attributes or calculate
            levelDisplays.forEach(display => {
                if (display.dataset.level) {
                    display.textContent = `Level ${display.dataset.level}`;
                }
            });

            xpBars.forEach(bar => {
                if (bar.dataset.xp) {
                    const xpProgress = (parseInt(bar.dataset.xp) % 100) / 100 * 100;
                    bar.style.width = `${xpProgress}%`;
                }
            });
            
        } catch (error) {
            console.error('Error loading user stats:', error);
        }
    }

    initializeAnimations() {
        // Animate progress bars
        const progressBars = document.querySelectorAll('.progress-bar');
        progressBars.forEach(bar => {
            const width = bar.dataset.progress || '0';
            setTimeout(() => {
                bar.style.width = `${width}%`;
            }, 500);
        });

        // Animate radial progress
        const radialProgress = document.querySelectorAll('.radial-progress');
        radialProgress.forEach(progress => {
            const value = progress.dataset.progress || '0';
            progress.style.setProperty('--progress', `${value}%`);
        });

        // Animate counters
        this.animateCounters();
    }

    animateCounters() {
        const counters = document.querySelectorAll('[data-counter]');
        counters.forEach(counter => {
            const target = parseInt(counter.dataset.counter);
            const duration = 2000;
            const step = target / (duration / 16);
            let current = 0;

            const timer = setInterval(() => {
                current += step;
                if (current >= target) {
                    current = target;
                    clearInterval(timer);
                }
                counter.textContent = Math.floor(current);
            }, 16);
        });
    }

    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        document.body.appendChild(toast);
        
        setTimeout(() => toast.classList.add('show'), 100);
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    window.cybersecTracker = new CyberSecTracker();
});

// Add CSS animation for XP popup
const style = document.createElement('style');
style.textContent = `
    @keyframes xpPopup {
        0% {
            transform: translate(-50%, -50%) scale(0);
            opacity: 0;
        }
        50% {
            transform: translate(-50%, -50%) scale(1.2);
            opacity: 1;
        }
        100% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);
