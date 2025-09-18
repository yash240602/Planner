"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IST_TIMEZONE = void 0;
exports.getISTDate = getISTDate;
exports.formatISTDate = formatISTDate;
exports.parseISTDate = parseISTDate;
exports.calculateNextReview = calculateNextReview;
exports.calculateStreak = calculateStreak;
exports.shouldEarnAchievement = shouldEarnAchievement;
exports.analyzeEnergyCorrelation = analyzeEnergyCorrelation;
exports.validateEmail = validateEmail;
exports.validatePassword = validatePassword;
exports.createRateLimitKey = createRateLimitKey;
exports.isWithinRateLimit = isWithinRateLimit;
const date_fns_1 = require("date-fns");
const date_fns_tz_1 = require("date-fns-tz");
// Indian timezone utilities
exports.IST_TIMEZONE = 'Asia/Kolkata';
function getISTDate(date) {
    const now = date || new Date();
    return (0, date_fns_tz_1.utcToZonedTime)(now, exports.IST_TIMEZONE);
}
function formatISTDate(date, formatStr = 'yyyy-MM-dd') {
    const istDate = (0, date_fns_tz_1.utcToZonedTime)(date, exports.IST_TIMEZONE);
    return (0, date_fns_1.format)(istDate, formatStr);
}
function parseISTDate(dateStr) {
    return (0, date_fns_tz_1.zonedTimeToUtc)(new Date(dateStr), exports.IST_TIMEZONE);
}
// Spaced repetition algorithm
function calculateNextReview(currentInterval, accuracy, reviewCount) {
    let nextInterval;
    if (accuracy >= 80) {
        // Good recall - increase interval
        nextInterval = Math.min(currentInterval * 2, 28); // Cap at 28 days
    }
    else if (accuracy >= 60) {
        // Moderate recall - maintain interval
        nextInterval = currentInterval;
    }
    else {
        // Poor recall - decrease interval
        nextInterval = Math.max(Math.floor(currentInterval / 2), 1);
    }
    // First few reviews use fixed intervals: 1, 3, 7, 14, 28
    if (reviewCount <= 4) {
        const fixedIntervals = [1, 3, 7, 14, 28];
        nextInterval = fixedIntervals[reviewCount] || 28;
    }
    const nextReviewDate = (0, date_fns_1.addDays)((0, date_fns_1.startOfDay)(getISTDate()), nextInterval);
    return { nextInterval, nextReviewDate };
}
// Achievement calculation utilities
function calculateStreak(sessions) {
    if (sessions.length === 0)
        return 0;
    const sortedSessions = sessions
        .map(s => (0, date_fns_1.startOfDay)(s.date))
        .sort((a, b) => b.getTime() - a.getTime());
    let streak = 1;
    let currentDate = sortedSessions[0];
    for (let i = 1; i < sortedSessions.length; i++) {
        const prevDate = sortedSessions[i];
        const daysDiff = (0, date_fns_1.differenceInDays)(currentDate, prevDate);
        if (daysDiff === 1) {
            streak++;
            currentDate = prevDate;
        }
        else {
            break;
        }
    }
    return streak;
}
function shouldEarnAchievement(badgeType, currentData, previousAchievements) {
    const hasEarned = previousAchievements.some(a => a.badgeType === badgeType);
    switch (badgeType) {
        case 'STREAK_7':
            return !hasEarned && currentData.streak >= 7;
        case 'STREAK_30':
            return !hasEarned && currentData.streak >= 30;
        case 'PERFECT_WEEK':
            return !hasEarned && currentData.perfectWeek === true;
        case 'EARLY_BIRD':
            return !hasEarned && currentData.morningStudySessions >= 5;
        case 'GYM_WARRIOR':
            return !hasEarned && currentData.gymSessions >= 10;
        default:
            return false;
    }
}
// Energy correlation analysis
function analyzeEnergyCorrelation(sessions) {
    const morningGym = sessions.filter(s => s.gymTiming === 'MORNING' && s.energyAfter);
    const eveningGym = sessions.filter(s => s.gymTiming === 'EVENING' && s.energyAfter);
    const noGym = sessions.filter(s => s.gymTiming === 'NONE' && s.energyAfter);
    const morningGymAvgEnergy = morningGym.length > 0
        ? morningGym.reduce((sum, s) => sum + (s.energyAfter || 0), 0) / morningGym.length
        : 0;
    const eveningGymAvgEnergy = eveningGym.length > 0
        ? eveningGym.reduce((sum, s) => sum + (s.energyAfter || 0), 0) / eveningGym.length
        : 0;
    const noGymAvgEnergy = noGym.length > 0
        ? noGym.reduce((sum, s) => sum + (s.energyAfter || 0), 0) / noGym.length
        : 0;
    let recommendation = 'Continue tracking to get personalized recommendations';
    if (morningGymAvgEnergy > eveningGymAvgEnergy && morningGymAvgEnergy > noGymAvgEnergy) {
        recommendation = 'Morning gym sessions boost your energy the most!';
    }
    else if (eveningGymAvgEnergy > morningGymAvgEnergy && eveningGymAvgEnergy > noGymAvgEnergy) {
        recommendation = 'Evening gym sessions work best for your energy levels';
    }
    return {
        morningGymAvgEnergy,
        eveningGymAvgEnergy,
        noGymAvgEnergy,
        recommendation
    };
}
// Validation utilities
function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}
function validatePassword(password) {
    const errors = [];
    if (password.length < 8) {
        errors.push('Password must be at least 8 characters long');
    }
    if (!/[A-Z]/.test(password)) {
        errors.push('Password must contain at least one uppercase letter');
    }
    if (!/[a-z]/.test(password)) {
        errors.push('Password must contain at least one lowercase letter');
    }
    if (!/\d/.test(password)) {
        errors.push('Password must contain at least one number');
    }
    return {
        isValid: errors.length === 0,
        errors
    };
}
// Rate limiting utilities
function createRateLimitKey(ip, endpoint) {
    return `rate_limit:${ip}:${endpoint}`;
}
function isWithinRateLimit(requestCount, windowMs, maxRequests) {
    return requestCount <= maxRequests;
}
//# sourceMappingURL=utils.js.map