import { FastifyInstance } from 'fastify'
import bcrypt from 'bcryptjs'

export async function authRoutes(fastify: FastifyInstance) {
    // Register new user
    fastify.post('/register', async (request, reply) => {
        const { name, email, password } = request.body as any;

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Mock user creation (replace with actual database call)
        const user = {
            id: 'user-' + Date.now(),
            name,
            email,
            createdAt: new Date(),
        };

        // Generate JWT token
        const token = fastify.jwt.sign({
            userId: user.id,
            email: user.email,
        });

        return reply.send({
            success: true,
            data: {
                user,
                token,
            },
            message: 'Registration successful'
        });
    });

    // Login user
    fastify.post('/login', async (request, reply) => {
        const { email, password } = request.body as any;

        // Mock user lookup (replace with actual database call)
        const user = {
            id: 'user-123',
            name: 'Test User',
            email,
            password: await bcrypt.hash('password123', 12), // Mock hashed password
            createdAt: new Date(),
        };

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password);

        if (!isValidPassword) {
            return reply.code(401).send({
                success: false,
                error: 'Invalid email or password'
            });
        }

        // Generate JWT token
        const token = fastify.jwt.sign({
            userId: user.id,
            email: user.email,
        });

        return reply.send({
            success: true,
            data: {
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    createdAt: user.createdAt,
                },
                token,
            },
            message: 'Login successful'
        });
    });
}