import { FastifyInstance } from 'fastify'
import bcrypt from 'bcryptjs'
import { prisma } from '@gate-tracker/database'
import { LoginSchema, RegisterSchema } from '@gate-tracker/shared'
import { AuthenticationError, ConflictError } from '../utils/error-handler'
import { cacheService, cacheKeys } from '../utils/redis'

export async function authRoutes(fastify: FastifyInstance) {
    // Register new user
    fastify.post('/register', async (request, reply) => {
        const body = RegisterSchema.parse(request.body)

        // Check if user already exists
        const existingUser = await prisma.user.findUnique({
            where: { email: body.email }
        })

        if (existingUser) {
            throw new ConflictError('User with this email already exists')
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(body.password, 12)

        // Create user
        const user = await prisma.user.create({
            data: {
                name: body.name,
                email: body.email,
                password: hashedPassword,
                timezone: body.timezone,
            },
            select: {
                id: true,
                name: true,
                email: true,
                timezone: true,
                createdAt: true,
            }
        })

        // Generate JWT token
        const token = fastify.jwt.sign({
            userId: user.id,
            email: user.email,
        })

        // Cache user session
        await cacheService.set(
            cacheKeys.userSession(user.id),
            { userId: user.id, email: user.email },
            24 * 60 * 60 // 24 hours
        )

        return reply.send({
            success: true,
            data: {
                user,
                token,
            },
            message: 'Registration successful'
        })
    })

    // Login user
    fastify.post('/login', async (request, reply) => {
        const body = LoginSchema.parse(request.body)

        // Find user
        const user = await prisma.user.findUnique({
            where: { email: body.email }
        })

        if (!user) {
            throw new AuthenticationError('Invalid email or password')
        }

        // Verify password
        const isValidPassword = await bcrypt.compare(body.password, user.password)

        if (!isValidPassword) {
            throw new AuthenticationError('Invalid email or password')
        }

        // Generate JWT token
        const token = fastify.jwt.sign({
            userId: user.id,
            email: user.email,
        })

        // Cache user session
        await cacheService.set(
            cacheKeys.userSession(user.id),
            { userId: user.id, email: user.email },
            24 * 60 * 60 // 24 hours
        )

        return reply.send({
            success: true,
            data: {
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    timezone: user.timezone,
                    createdAt: user.createdAt,
                },
                token,
            },
            message: 'Login successful'
        })
    })

    // Get current user profile
    fastify.get('/profile', {
        preHandler: [(fastify as any).authenticate]
    }, async (request: any, reply) => {
        const userId = request.user.userId

        // Try cache first
        const cachedUser = await cacheService.get(cacheKeys.userSession(userId))

        if (cachedUser) {
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    timezone: true,
                    createdAt: true,
                }
            })

            return reply.send({
                success: true,
                data: { user }
            })
        }

        throw new AuthenticationError('Session expired')
    })

    // Logout user
    fastify.post('/logout', {
        preHandler: [(fastify as any).authenticate]
    }, async (request: any, reply) => {
        const userId = request.user.userId

        // Clear cached session
        await cacheService.del(cacheKeys.userSession(userId))

        return reply.send({
            success: true,
            message: 'Logout successful'
        })
    })

    // Refresh token
    fastify.post('/refresh', {
        preHandler: [(fastify as any).authenticate]
    }, async (request: any, reply) => {
        const userId = request.user.userId
        const email = request.user.email

        // Generate new token
        const token = fastify.jwt.sign({
            userId,
            email,
        })

        // Extend cache
        await cacheService.set(
            cacheKeys.userSession(userId),
            { userId, email },
            24 * 60 * 60 // 24 hours
        )

        return reply.send({
            success: true,
            data: { token },
            message: 'Token refreshed'
        })
    })
}