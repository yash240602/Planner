export declare const IST_TIMEZONE = "Asia/Kolkata";
export declare function getISTDate(date?: Date): Date;
export declare function formatISTDate(date: Date, formatStr?: string): string;
export declare function parseISTDate(dateStr: string): Date;
export declare function calculateNextReview(currentInterval: number, accuracy: number, reviewCount: number): {
    nextInterval: number;
    nextReviewDate: Date;
};
export declare function calculateStreak(sessions: Array<{
    date: Date;
}>): number;
export declare function shouldEarnAchievement(badgeType: string, currentData: any, previousAchievements: Array<{
    badgeType: string;
    earnedAt: Date;
}>): boolean;
export declare function analyzeEnergyCorrelation(sessions: Array<{
    gymTiming: string;
    energyBefore?: number;
    energyAfter?: number;
}>): {
    morningGymAvgEnergy: number;
    eveningGymAvgEnergy: number;
    noGymAvgEnergy: number;
    recommendation: string;
};
export declare function validateEmail(email: string): boolean;
export declare function validatePassword(password: string): {
    isValid: boolean;
    errors: string[];
};
export declare function createRateLimitKey(ip: string, endpoint: string): string;
export declare function isWithinRateLimit(requestCount: number, windowMs: number, maxRequests: number): boolean;
//# sourceMappingURL=utils.d.ts.map