# Overview

CyberSec Tracker is a gamified cybersecurity tracking application that helps security researchers and bug bounty hunters manage challenges, track vulnerabilities, monitor earnings, and analyze their productivity. The system uses an XP-based leveling system with achievements to motivate users through their cybersecurity journey.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Backend Architecture
- **Framework**: Flask (Python) with modular route handling
- **ORM**: SQLAlchemy with declarative base for database operations
- **Database**: PostgreSQL with connection pooling and health checks
- **Session Management**: Flask sessions with configurable secret keys
- **CORS**: Enabled for cross-origin requests
- **Proxy Support**: ProxyFix middleware for deployment behind reverse proxies

## Database Design
- **User System**: Single-user application with default user creation
- **Challenge Management**: Time-bound challenges with goals for money and vulnerabilities
- **Vulnerability Tracking**: Categorized by severity (Critical/High/Medium/Low) with company and bounty information
- **Work Sessions**: Time tracking with activity detection and daily aggregation
- **Earnings**: Financial tracking linked to challenges
- **Achievements**: XP-based progression system with unlockable rewards

## Frontend Architecture
- **Styling**: Tailwind CSS with custom cyberpunk dark theme
- **UI Components**: Glass-morphism design with neon accents and animations
- **Charts**: Chart.js for analytics visualization
- **Notifications**: SweetAlert2 for user feedback
- **Icons**: Feather icons for consistent iconography
- **Fonts**: Orbitron and Source Code Pro for cyberpunk aesthetic

## Time Management System
- **Timezone Handling**: Cairo timezone integration via worldtimeapi.org
- **Activity Detection**: Real-time user activity monitoring with 2-minute intervals
- **Session Tracking**: Automatic work session creation and time aggregation
- **Daily Reset**: Midnight-based daily statistics reset

## Gamification System
- **XP Calculation**: Points awarded for vulnerabilities (50), earnings (30), work sessions (10 per 10min), and challenge completion (200)
- **Achievement Engine**: 8 different achievement types including streaks, milestones, and behavior patterns
- **Level Progression**: 100 XP per level with visual progress indicators
- **Progress Tracking**: Real-time progress bars for challenges, goals, and daily targets

# External Dependencies

## APIs and Services
- **World Time API**: Africa/Cairo timezone for accurate local time handling
- **Fallback**: UTC timezone when external API is unavailable

## Frontend Libraries
- **Tailwind CSS**: Utility-first CSS framework via CDN
- **Chart.js**: Data visualization and analytics charts
- **SweetAlert2**: Modern alert and confirmation dialogs
- **Feather Icons**: Lightweight icon set
- **Google Fonts**: Orbitron and Source Code Pro typography

## Database Requirements
- **PostgreSQL**: Primary database with connection string configuration
- **SQLAlchemy**: ORM with automatic table creation and relationship management

## Browser Features
- **Activity Detection**: Mouse, keyboard, click, and scroll event monitoring
- **Local Storage**: Client-side state management for tracking sessions
- **Real-time Updates**: 1-second interval countdown timers and progress updates