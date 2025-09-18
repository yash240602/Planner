import { z } from 'zod';

export const CalendarPdfSchema = z.object({
  month: z.number().min(1).max(12),
  year: z.number().min(2024).max(2030),
  format: z.enum(['A2', 'A3']).default('A2'),
});

export type CalendarPdfInput = z.infer<typeof CalendarPdfSchema>;