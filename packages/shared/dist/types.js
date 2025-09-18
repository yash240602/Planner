"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CalendarPdfSchema = exports.AchievementSchema = exports.GirlfriendShareSchema = exports.RegisterSchema = exports.LoginSchema = exports.SpacedReviewSchema = exports.StudySessionSchema = void 0;
const zod_1 = require("zod");
// Study Session Types
exports.StudySessionSchema = zod_1.z.object({
    id: zod_1.z.string().optional(),
    userId: zod_1.z.string(),
    date: zod_1.z.string().or(zod_1.z.date()),
    gateTopic: zod_1.z.string().optional(),
    dsaProblems: zod_1.z.number().min(0).default(0),
    mlConcept: zod_1.z.string().optional(),
    javaTask: zod_1.z.string().optional(),
    gymTiming: zod_1.z.enum(['NONE', 'MORNING', 'EVENING']).default('NONE'),
    energyBefore: zod_1.z.number().min(1).max(10).optional(),
    energyAfter: zod_1.z.number().min(1).max(10).optional(),
    dailyWin: zod_1.z.string().optional(),
    studyBlocks: zod_1.z.number().min(0).default(0),
    totalMinutes: zod_1.z.number().min(0).default(0),
});
// Spaced Repetition Types
exports.SpacedReviewSchema = zod_1.z.object({
    id: zod_1.z.string().optional(),
    userId: zod_1.z.string(),
    topic: zod_1.z.string().min(1),
    subjectType: zod_1.z.enum(['GATE_THEORY', 'DSA_PRACTICE', 'ML_LEARNING', 'JAVA_BACKEND']),
    firstLearned: zod_1.z.string().or(zod_1.z.date()),
    nextReview: zod_1.z.string().or(zod_1.z.date()),
    intervalDays: zod_1.z.number().min(1),
    accuracyScore: zod_1.z.number().min(0).max(100).default(0),
    masteryLevel: zod_1.z.enum(['LEARNING', 'REVIEWING', 'MASTERED']).default('LEARNING'),
    reviewCount: zod_1.z.number().min(0).default(0),
});
// Authentication Types
exports.LoginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(8),
});
exports.RegisterSchema = zod_1.z.object({
    name: zod_1.z.string().min(2),
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(8),
    timezone: zod_1.z.string().default('Asia/Kolkata'),
});
// Girlfriend Sharing Types
exports.GirlfriendShareSchema = zod_1.z.object({
    girlfriendName: zod_1.z.string().min(1),
    permissions: zod_1.z.object({
        viewProgress: zod_1.z.boolean().default(true),
        viewAchievements: zod_1.z.boolean().default(true),
        addComments: zod_1.z.boolean().default(true),
        viewCalendar: zod_1.z.boolean().default(false),
    }),
    expiryDays: zod_1.z.number().min(1).max(365).default(30),
});
// Achievement Types
exports.AchievementSchema = zod_1.z.object({
    id: zod_1.z.string().optional(),
    userId: zod_1.z.string(),
    badgeType: zod_1.z.enum([
        'STREAK_7',
        'STREAK_30',
        'PERFECT_WEEK',
        'MONTHLY_CHAMPION',
        'EARLY_BIRD',
        'NIGHT_OWL',
        'GYM_WARRIOR',
        'CONSISTENCY_KING'
    ]),
    streakCount: zod_1.z.number().min(0).default(0),
    celebrationMessage: zod_1.z.string().optional(),
});
// Calendar Types
exports.CalendarPdfSchema = zod_1.z.object({
    month: zod_1.z.number().min(1).max(12),
    year: zod_1.z.number().min(2024).max(2030),
    format: zod_1.z.enum(['A2', 'A3']).default('A3'),
});
//# sourceMappingURL=types.js.map