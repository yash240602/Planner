import Fastify from 'fastify'

async function start() {
  const app = Fastify({ logger: true })
  
  app.get('/health', async () => ({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    port: 8080
  }))
  
  try {
    await app.listen({ port: 8080, host: '0.0.0.0' })
    console.log('🚀 Server running on http://localhost:8080')
    console.log('📋 Test: curl http://localhost:8080/health')
  } catch (err) {
    console.error(err)
    process.exit(1)
  }
}

start()