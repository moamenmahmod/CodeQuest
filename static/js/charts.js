// Charts and Analytics JavaScript
class ChartManager {
    constructor() {
        this.charts = {};
        this.initializeCharts();
    }

    async initializeCharts() {
        try {
            const response = await fetch('/api/analytics/data');
            const data = await response.json();
            
            this.createVulnerabilityChart(data.vulnerabilities);
            this.createWorkSessionChart(data.work_sessions);
            this.createEarningsChart(data.earnings);
            this.createProductivityHeatmap(data.work_sessions);
            
        } catch (error) {
            console.error('Error loading analytics data:', error);
        }
    }

    createVulnerabilityChart(vulnData) {
        const ctx = document.getElementById('vulnerabilityChart');
        if (!ctx) return;

        const severityColors = {
            'Critical': '#dc2626',
            'High': '#f97316', 
            'Medium': '#eab308',
            'Low': '#22c55e'
        };

        const labels = vulnData.map(v => v.severity);
        const counts = vulnData.map(v => v.count);
        const colors = vulnData.map(v => severityColors[v.severity]);

        this.charts.vulnerability = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: counts,
                    backgroundColor: colors,
                    borderColor: colors.map(color => color + '80'),
                    borderWidth: 2,
                    hoverBorderWidth: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#ffffff',
                            font: {
                                family: 'Source Code Pro',
                                size: 12
                            },
                            padding: 20,
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(26, 26, 46, 0.9)',
                        titleColor: '#8b5cf6',
                        bodyColor: '#ffffff',
                        borderColor: '#8b5cf6',
                        borderWidth: 1,
                        callbacks: {
                            label: function(context) {
                                const severity = context.label;
                                const count = context.parsed;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((count / total) * 100).toFixed(1);
                                return `${severity}: ${count} (${percentage}%)`;
                            }
                        }
                    }
                },
                animation: {
                    animateRotate: true,
                    duration: 2000
                }
            }
        });
    }

    createWorkSessionChart(workData) {
        const ctx = document.getElementById('workSessionChart');
        if (!ctx) return;

        // Fill in missing dates with 0 minutes
        const last30Days = this.getLast30Days();
        const workMap = new Map(workData.map(w => [w.date, w.minutes]));
        
        const labels = last30Days.map(date => {
            const d = new Date(date);
            return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        });
        
        const data = last30Days.map(date => workMap.get(date) || 0);

        this.charts.workSession = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Minutes Worked',
                    data: data,
                    borderColor: '#8b5cf6',
                    backgroundColor: 'rgba(139, 92, 246, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#8b5cf6',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 5,
                    pointHoverRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    intersect: false,
                    mode: 'index'
                },
                scales: {
                    x: {
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#a3a3a3',
                            font: {
                                family: 'Source Code Pro'
                            }
                        }
                    },
                    y: {
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#a3a3a3',
                            font: {
                                family: 'Source Code Pro'
                            },
                            callback: function(value) {
                                const hours = Math.floor(value / 60);
                                const minutes = value % 60;
                                return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
                            }
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(26, 26, 46, 0.9)',
                        titleColor: '#8b5cf6',
                        bodyColor: '#ffffff',
                        borderColor: '#8b5cf6',
                        borderWidth: 1,
                        callbacks: {
                            label: function(context) {
                                const minutes = context.parsed.y;
                                const hours = Math.floor(minutes / 60);
                                const mins = minutes % 60;
                                return `Work Time: ${hours}h ${mins}m`;
                            }
                        }
                    }
                },
                animation: {
                    duration: 2000,
                    easing: 'easeInOutQuart'
                }
            }
        });
    }

    createEarningsChart(earningsData) {
        const ctx = document.getElementById('earningsChart');
        if (!ctx) return;

        // Aggregate earnings by date
        const earningsMap = new Map();
        earningsData.forEach(earning => {
            const existing = earningsMap.get(earning.date) || 0;
            earningsMap.set(earning.date, existing + earning.amount);
        });

        const last30Days = this.getLast30Days();
        const labels = last30Days.map(date => {
            const d = new Date(date);
            return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        });
        
        const data = last30Days.map(date => earningsMap.get(date) || 0);

        this.charts.earnings = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Earnings ($)',
                    data: data,
                    backgroundColor: 'rgba(6, 182, 212, 0.7)',
                    borderColor: '#06b6d4',
                    borderWidth: 2,
                    borderRadius: 4,
                    borderSkipped: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#a3a3a3',
                            font: {
                                family: 'Source Code Pro'
                            }
                        }
                    },
                    y: {
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#a3a3a3',
                            font: {
                                family: 'Source Code Pro'
                            },
                            callback: function(value) {
                                return '$' + value.toFixed(0);
                            }
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(26, 26, 46, 0.9)',
                        titleColor: '#06b6d4',
                        bodyColor: '#ffffff',
                        borderColor: '#06b6d4',
                        borderWidth: 1,
                        callbacks: {
                            label: function(context) {
                                return `Earnings: $${context.parsed.y.toFixed(2)}`;
                            }
                        }
                    }
                },
                animation: {
                    duration: 2000,
                    easing: 'easeInOutQuart'
                }
            }
        });
    }

    createProductivityHeatmap(workData) {
        const heatmapContainer = document.getElementById('productivityHeatmap');
        if (!heatmapContainer) return;

        const last90Days = this.getLast90Days();
        const workMap = new Map(workData.map(w => [w.date, w.minutes]));
        
        heatmapContainer.innerHTML = '';
        heatmapContainer.className = 'heatmap-container';

        last90Days.forEach(date => {
            const minutes = workMap.get(date) || 0;
            const day = document.createElement('div');
            day.className = 'heatmap-day';
            
            // Color intensity based on work time
            let intensity = 0;
            if (minutes > 0) {
                intensity = Math.min(minutes / 480, 1); // Max at 8 hours
                day.classList.add('active');
                day.style.opacity = 0.3 + (intensity * 0.7);
            }
            
            day.title = `${date}: ${Math.floor(minutes / 60)}h ${minutes % 60}m`;
            day.addEventListener('mouseenter', this.showHeatmapTooltip.bind(this));
            
            heatmapContainer.appendChild(day);
        });
    }

    showHeatmapTooltip(e) {
        const tooltip = document.createElement('div');
        tooltip.className = 'heatmap-tooltip';
        tooltip.textContent = e.target.title;
        tooltip.style.cssText = `
            position: absolute;
            background: rgba(26, 26, 46, 0.9);
            color: white;
            padding: 0.5rem;
            border-radius: 4px;
            font-size: 0.8rem;
            z-index: 1000;
            pointer-events: none;
            border: 1px solid rgba(139, 92, 246, 0.5);
        `;
        
        document.body.appendChild(tooltip);
        
        const updatePosition = (e) => {
            tooltip.style.left = e.pageX + 10 + 'px';
            tooltip.style.top = e.pageY - 30 + 'px';
        };
        
        updatePosition(e);
        e.target.addEventListener('mousemove', updatePosition);
        e.target.addEventListener('mouseleave', () => {
            tooltip.remove();
        });
    }

    getLast30Days() {
        const days = [];
        for (let i = 29; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            days.push(date.toISOString().split('T')[0]);
        }
        return days;
    }

    getLast90Days() {
        const days = [];
        for (let i = 89; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            days.push(date.toISOString().split('T')[0]);
        }
        return days;
    }

    updateCharts() {
        // Refresh all charts with new data
        this.initializeCharts();
    }

    destroyCharts() {
        Object.values(this.charts).forEach(chart => {
            if (chart) chart.destroy();
        });
        this.charts = {};
    }
}

// Initialize charts when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    if (document.querySelector('#vulnerabilityChart, #workSessionChart, #earningsChart')) {
        window.chartManager = new ChartManager();
    }
});
