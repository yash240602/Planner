import { z } from 'zod'

// Study Session Types
export const StudySessionSchema = z.object({
  id: z.string().optional(),
  userId: z.string(),
  date: z.string().or(z.date()),
  gateTopic: z.string().optional(),
  dsaProblems: z.number().min(0).default(0),
  mlConcept: z.string().optional(),
  javaTask: z.string().optional(),
  gymTiming: z.enum(['NONE', 'MORNING', 'EVENING']).default('NONE'),
  energyBefore: z.number().min(1).max(10).optional(),
  energyAfter: z.number().min(1).max(10).optional(),
  dailyWin: z.string().optional(),
  studyBlocks: z.number().min(0).default(0),
  totalMinutes: z.number().min(0).default(0),
})

export type StudySession = z.infer<typeof StudySessionSchema>

// Spaced Repetition Types
export const SpacedReviewSchema = z.object({
  id: z.string().optional(),
  userId: z.string(),
  topic: z.string().min(1),
  subjectType: z.enum(['GATE_THEORY', 'DSA_PRACTICE', 'ML_LEARNING', 'JAVA_BACKEND']),
  firstLearned: z.string().or(z.date()),
  nextReview: z.string().or(z.date()),
  intervalDays: z.number().min(1),
  accuracyScore: z.number().min(0).max(100).default(0),
  masteryLevel: z.enum(['LEARNING', 'REVIEWING', 'MASTERED']).default('LEARNING'),
  reviewCount: z.number().min(0).default(0),
})

export type SpacedReview = z.infer<typeof SpacedReviewSchema>

// Authentication Types
export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
})

export const RegisterSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  timezone: z.string().default('Asia/Kolkata'),
})

export type LoginRequest = z.infer<typeof LoginSchema>
export type RegisterRequest = z.infer<typeof RegisterSchema>

// Girlfriend Sharing Types
export const GirlfriendShareSchema = z.object({
  girlfriendName: z.string().min(1),
  permissions: z.object({
    viewProgress: z.boolean().default(true),
    viewAchievements: z.boolean().default(true),
    addComments: z.boolean().default(true),
    viewCalendar: z.boolean().default(false),
  }),
  expiryDays: z.number().min(1).max(365).default(30),
})

export type GirlfriendShareRequest = z.infer<typeof GirlfriendShareSchema>

// Achievement Types
export const AchievementSchema = z.object({
  id: z.string().optional(),
  userId: z.string(),
  badgeType: z.enum([
    'STREAK_7',
    'STREAK_30', 
    'PERFECT_WEEK',
    'MONTHLY_CHAMPION',
    'EARLY_BIRD',
    'NIGHT_OWL',
    'GYM_WARRIOR',
    'CONSISTENCY_KING'
  ]),
  streakCount: z.number().min(0).default(0),
  celebrationMessage: z.string().optional(),
})

export type Achievement = z.infer<typeof AchievementSchema>

// Calendar Types
export const CalendarPdfSchema = z.object({
  month: z.number().min(1).max(12),
  year: z.number().min(2024).max(2030),
  format: z.enum(['A2', 'A3']).default('A3'),
})

export type CalendarPdfRequest = z.infer<typeof CalendarPdfSchema>

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

// Real-time Event Types
export interface ProgressUpdateEvent {
  type: 'STUDY_SESSION_UPDATED' | 'ACHIEVEMENT_EARNED' | 'STREAK_UPDATED'
  userId: string
  data: any
  timestamp: Date
}

export interface GirlfriendNotification {
  type: 'DAILY_WIN' | 'STREAK_MILESTONE' | 'ACHIEVEMENT_EARNED'
  message: string
  data: any
  timestamp: Date
}