import { z } from 'zod';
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
export type CalendarPdfInput = z.infer<typeof CalendarPdfSchema>;
//# sourceMappingURL=calendar.d.ts.map