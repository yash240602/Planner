import { z } from 'zod';

export const StudySessionSchema = z.object({
  date: z.string(),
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
});

export type StudySessionInput = z.infer<typeof StudySessionSchema>;