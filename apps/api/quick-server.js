const Fastify = require('fastify')

async function start() {
  const fastify = Fastify({ logger: true })

  // Simple health check
  fastify.get('/health', async (request, reply) => {
    return { status: 'ok', message: 'GATE Study Tracker API is running!' }
  })

  // Simple test endpoint
  fastify.get('/test', async (request, reply) => {
    return { message: 'Hello from your GATE Study Tracker!' }
  })

  try {
    await fastify.listen({ port: 8080, host: '0.0.0.0' })
    console.log('🚀 Server running at http://localhost:8080')
    console.log('📋 Health check: http://localhost:8080/health')
    console.log('🧪 Test endpoint: http://localhost:8080/test')
  } catch (err) {
    console.error('Error:', err)
    process.exit(1)
  }
}

start()