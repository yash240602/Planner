import { build } from './app-minimal'

const fastify = build()

// Start server
const start = async () => {
  try {
    const port = 3001
    const host = 'localhost'
    
    await fastify.listen({ port, host })
    console.log(`🚀 API server running on http://${host}:${port}`)
    console.log(`📋 Health check: http://${host}:${port}/health`)
    console.log(`🔐 Auth endpoints: http://${host}:${port}/api/auth/login`)
  } catch (err) {
    fastify.log.error(err)
    process.exit(1)
  }
}

start()