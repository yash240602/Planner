import 'fastify'

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: import('fastify').preHandlerHookHandler
  }
  
  interface FastifyRequest {
    user?: {
      id: string
      email: string
    }
  }
}