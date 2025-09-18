import { build } from './app'
import { redisClient } from './utils/redis'

const fastify = build()



// Graceful shutdown
const gracefulShutdown = async () => {
  console.log('Shutting down gracefully...')
  await redisClient.quit()
  await fastify.close()
  process.exit(0)
}

process.on('SIGTERM', gracefulShutdown)
process.on('SIGINT', gracefulShutdown)

// Start server
const start = async () => {
  try {
    const port = parseInt(process.env.API_PORT || '3001')
    const host = process.env.API_HOST || 'localhost'
    
    await fastify.listen({ port, host })
    console.log(`🚀 API server running on http://${host}:${port}`)
  } catch (err) {
    fastify.log.error(err)
    process.exit(1)
  }
}

start()