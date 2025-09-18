"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StudySessionSchema = void 0;
const zod_1 = require("zod");
exports.StudySessionSchema = zod_1.z.object({
    date: zod_1.z.string(),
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
//# sourceMappingURL=study.js.map