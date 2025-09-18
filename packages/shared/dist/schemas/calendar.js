"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CalendarPdfSchema = void 0;
const zod_1 = require("zod");
exports.CalendarPdfSchema = zod_1.z.object({
    month: zod_1.z.number().min(1).max(12),
    year: zod_1.z.number().min(2024).max(2030),
    format: zod_1.z.enum(['A2', 'A3']).default('A2'),
});
//# sourceMappingURL=calendar.js.map