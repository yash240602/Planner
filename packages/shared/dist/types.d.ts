import { z } from 'zod';
export declare const StudySessionSchema: z.ZodObject<{
    id: z.ZodOptional<z.ZodString>;
    userId: z.ZodString;
    date: z.ZodUnion<[z.ZodString, z.ZodDate]>;
    gateTopic: z.ZodOptional<z.ZodString>;
    dsaProblems: z.ZodDefault<z.ZodNumber>;
    mlConcept: z.ZodOptional<z.ZodString>;
    javaTask: z.ZodOptional<z.ZodString>;
    gymTiming: z.ZodDefault<z.ZodEnum<["NONE", "MORNING", "EVENING"]>>;
    energyBefore: z.ZodOptional<z.ZodNumber>;
    energyAfter: z.ZodOptional<z.ZodNumber>;
    dailyWin: z.ZodOptional<z.ZodString>;
    studyBlocks: z.ZodDefault<z.ZodNumber>;
    totalMinutes: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    date: string | Date;
    dsaProblems: number;
    gymTiming: "NONE" | "MORNING" | "EVENING";
    studyBlocks: number;
    totalMinutes: number;
    userId: string;
    gateTopic?: string | undefined;
    mlConcept?: string | undefined;
    javaTask?: string | undefined;
    energyBefore?: number | undefined;
    energyAfter?: number | undefined;
    dailyWin?: string | undefined;
    id?: string | undefined;
}, {
    date: string | Date;
    userId: string;
    gateTopic?: string | undefined;
    dsaProblems?: number | undefined;
    mlConcept?: string | undefined;
    javaTask?: string | undefined;
    gymTiming?: "NONE" | "MORNING" | "EVENING" | undefined;
    energyBefore?: number | undefined;
    energyAfter?: number | undefined;
    dailyWin?: string | undefined;
    studyBlocks?: number | undefined;
    totalMinutes?: number | undefined;
    id?: string | undefined;
}>;
export type StudySession = z.infer<typeof StudySessionSchema>;
export declare const SpacedReviewSchema: z.ZodObject<{
    id: z.ZodOptional<z.ZodString>;
    userId: z.ZodString;
    topic: z.ZodString;
    subjectType: z.ZodEnum<["GATE_THEORY", "DSA_PRACTICE", "ML_LEARNING", "JAVA_BACKEND"]>;
    firstLearned: z.ZodUnion<[z.ZodString, z.ZodDate]>;
    nextReview: z.ZodUnion<[z.ZodString, z.ZodDate]>;
    intervalDays: z.ZodNumber;
    accuracyScore: z.ZodDefault<z.ZodNumber>;
    masteryLevel: z.ZodDefault<z.ZodEnum<["LEARNING", "REVIEWING", "MASTERED"]>>;
    reviewCount: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    userId: string;
    topic: string;
    subjectType: "GATE_THEORY" | "DSA_PRACTICE" | "ML_LEARNING" | "JAVA_BACKEND";
    firstLearned: string | Date;
    nextReview: string | Date;
    intervalDays: number;
    accuracyScore: number;
    masteryLevel: "LEARNING" | "REVIEWING" | "MASTERED";
    reviewCount: number;
    id?: string | undefined;
}, {
    userId: string;
    topic: string;
    subjectType: "GATE_THEORY" | "DSA_PRACTICE" | "ML_LEARNING" | "JAVA_BACKEND";
    firstLearned: string | Date;
    nextReview: string | Date;
    intervalDays: number;
    id?: string | undefined;
    accuracyScore?: number | undefined;
    masteryLevel?: "LEARNING" | "REVIEWING" | "MASTERED" | undefined;
    reviewCount?: number | undefined;
}>;
export type SpacedReview = z.infer<typeof SpacedReviewSchema>;
export declare const LoginSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
}, {
    email: string;
    password: string;
}>;
export declare const RegisterSchema: z.ZodObject<{
    name: z.ZodString;
    email: z.ZodString;
    password: z.ZodString;
    timezone: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name: string;
    email: string;
    password: string;
    timezone: string;
}, {
    name: string;
    email: string;
    password: string;
    timezone?: string | undefined;
}>;
export type LoginRequest = z.infer<typeof LoginSchema>;
export type RegisterRequest = z.infer<typeof RegisterSchema>;
export declare const GirlfriendShareSchema: z.ZodObject<{
    girlfriendName: z.ZodString;
    permissions: z.ZodObject<{
        viewProgress: z.ZodDefault<z.ZodBoolean>;
        viewAchievements: z.ZodDefault<z.ZodBoolean>;
        addComments: z.ZodDefault<z.ZodBoolean>;
        viewCalendar: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        viewProgress: boolean;
        viewAchievements: boolean;
        addComments: boolean;
        viewCalendar: boolean;
    }, {
        viewProgress?: boolean | undefined;
        viewAchievements?: boolean | undefined;
        addComments?: boolean | undefined;
        viewCalendar?: boolean | undefined;
    }>;
    expiryDays: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    girlfriendName: string;
    permissions: {
        viewProgress: boolean;
        viewAchievements: boolean;
        addComments: boolean;
        viewCalendar: boolean;
    };
    expiryDays: number;
}, {
    girlfriendName: string;
    permissions: {
        viewProgress?: boolean | undefined;
        viewAchievements?: boolean | undefined;
        addComments?: boolean | undefined;
        viewCalendar?: boolean | undefined;
    };
    expiryDays?: number | undefined;
}>;
export type GirlfriendShareRequest = z.infer<typeof GirlfriendShareSchema>;
export declare const AchievementSchema: z.ZodObject<{
    id: z.ZodOptional<z.ZodString>;
    userId: z.ZodString;
    badgeType: z.ZodEnum<["STREAK_7", "STREAK_30", "PERFECT_WEEK", "MONTHLY_CHAMPION", "EARLY_BIRD", "NIGHT_OWL", "GYM_WARRIOR", "CONSISTENCY_KING"]>;
    streakCount: z.ZodDefault<z.ZodNumber>;
    celebrationMessage: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    userId: string;
    badgeType: "STREAK_7" | "STREAK_30" | "PERFECT_WEEK" | "MONTHLY_CHAMPION" | "EARLY_BIRD" | "NIGHT_OWL" | "GYM_WARRIOR" | "CONSISTENCY_KING";
    streakCount: number;
    id?: string | undefined;
    celebrationMessage?: string | undefined;
}, {
    userId: string;
    badgeType: "STREAK_7" | "STREAK_30" | "PERFECT_WEEK" | "MONTHLY_CHAMPION" | "EARLY_BIRD" | "NIGHT_OWL" | "GYM_WARRIOR" | "CONSISTENCY_KING";
    id?: string | undefined;
    streakCount?: number | undefined;
    celebrationMessage?: string | undefined;
}>;
export type Achievement = z.infer<typeof AchievementSchema>;
export declare const CalendarPdfSchema: z.ZodObject<{
    month: z.ZodNumber;
    year: z.ZodNumber;
    format: z.ZodDefault<z.ZodEnum<["A2", "A3"]>>;
}, "strip", z.ZodTypeAny, {
    month: number;
    year: number;
    format: "A2" | "A3";
}, {
    month: number;
    year: number;
    format?: "A2" | "A3" | undefined;
}>;
export type CalendarPdfRequest = z.infer<typeof CalendarPdfSchema>;
export interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
}
export interface PaginatedResponse<T> extends ApiResponse<T[]> {
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}
export interface ProgressUpdateEvent {
    type: 'STUDY_SESSION_UPDATED' | 'ACHIEVEMENT_EARNED' | 'STREAK_UPDATED';
    userId: string;
    data: any;
    timestamp: Date;
}
export interface GirlfriendNotification {
    type: 'DAILY_WIN' | 'STREAK_MILESTONE' | 'ACHIEVEMENT_EARNED';
    message: string;
    data: any;
    timestamp: Date;
}
//# sourceMappingURL=types.d.ts.map