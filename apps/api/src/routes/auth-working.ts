import { FastifyInstance } from 'fastify'
import bcrypt from 'bcryptjs'

// Mock database for now
const mockUsers: any[] = []

export async function authRoutes(fastify: FastifyInstance) {
    // Register new user
    fastify.post('/register', async (request, reply) => {
        try {
            const { name, email, password } = request.body as any

            // Check if user exists
            const existingUser = mockUsers.find(u => u.email === email)
            if (existingUser) {
                return reply.code(409).send({
                    success: false,
                    error: 'User already exists'
                })
            }

            // Hash password
            const hashedPassword = await bcrypt.hash(password, 12)

            // Create user
            const user = {
                id: 'user-' + Date.now(),
                name,
                email,
                password: hashedPassword,
                createdAt: new Date()
            }

            mockUsers.push(user)

            // Generate JWT token
            const token = fastify.jwt.sign({
                userId: user.id,
                email: user.email,
            })

            return reply.send({
                success: true,
                data: {
                    user: {
                        id: user.id,
                        name: user.name,
                        email: user.email,
                        createdAt: user.createdAt
                    },
                    token,
                },
                message: 'Registration successful'
            })
        } catch (error) {
            return reply.code(500).send({
                success: false,
                error: 'Registration failed'
            })
        }
    })

    // Login user
    fastify.post('/login', async (request, reply) => {
        try {
            const { email, password } = request.body as any

            // Find user
            const user = mockUsers.find(u => u.email === email)
            if (!user) {
                return reply.code(401).send({
                    success: false,
                    error: 'Invalid credentials'
                })
            }

            // Verify password
            const isValid = await bcrypt.compare(password, user.password)
            if (!isValid) {
                return reply.code(401).send({
                    success: false,
                    error: 'Invalid credentials'
                })
            }

            // Generate JWT token
            const token = fastify.jwt.sign({
                userId: user.id,
                email: user.email,
            })

            return reply.send({
                success: true,
                data: {
                    user: {
                        id: user.id,
                        name: user.name,
                        email: user.email,
                        createdAt: user.createdAt
                    },
                    token,
                },
                message: 'Login successful'
            })
        } catch (error) {
            return reply.code(500).send({
                success: false,
                error: 'Login failed'
            })
        }
    })

    // Get profile (protected route)
    fastify.get('/profile', {
        preHandler: [(fastify as any).authenticate]
    }, async (request: any, reply) => {
        try {
            const userId = request.user.userId
            const user = mockUsers.find(u => u.id === userId)
            
            if (!user) {
                return reply.code(404).send({
                    success: false,
                    error: 'User not found'
                })
            }

            return reply.send({
                success: true,
                data: {
                    user: {
                        id: user.id,
                        name: user.name,
                        email: user.email,
                        createdAt: user.createdAt
                    }
                }
            })
        } catch (error) {
            return reply.code(500).send({
                success: false,
                error: 'Failed to get profile'
            })
        }
    })
}