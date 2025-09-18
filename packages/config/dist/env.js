import { z } from 'zod';
const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    DATABASE_URL: z.string().default('postgresql://localhost:5432/gate_tracker'),
    JWT_SECRET: z.string().min(32).default('test-secret-key-for-development-only-change-in-production'),
    REDIS_URL: z.string().url().optional(),
    PORT: z.string().transform(v => parseInt(v)).default('3001')
});
export const env = envSchema.parse(process.env);
export default env;
