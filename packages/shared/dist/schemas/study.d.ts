import { z } from 'zod';
export declare const StudySessionSchema: z.ZodObject<{
    date: z.ZodString;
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
    date: string;
    dsaProblems: number;
    gymTiming: "NONE" | "MORNING" | "EVENING";
    studyBlocks: number;
    totalMinutes: number;
    gateTopic?: string | undefined;
    mlConcept?: string | undefined;
    javaTask?: string | undefined;
    energyBefore?: number | undefined;
    energyAfter?: number | undefined;
    dailyWin?: string | undefined;
}, {
    date: string;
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
}>;
export type StudySessionInput = z.infer<typeof StudySessionSchema>;
//# sourceMappingURL=study.d.ts.map