import Fastify from 'fastify'

async function buildApp() {
  const app = Fastify({ 
    logger: true 
  })

  // Health check route
  app.get('/health', async () => ({ 
    ok: true, 
    timestamp: Date.now(),
    message: 'GATE Study Tracker API is running!'
  }))

  return app
}

async function start() {
  try {
    const PORT = Number(process.env.PORT ?? 3001)
    const app = await buildApp()
    
    await app.listen({ 
      host: '0.0.0.0', 
      port: PORT 
    })
    
    console.log(`🚀 Server running on http://localhost:${PORT}`)
    console.log(`📋 Health check: http://localhost:${PORT}/health`)
    
  } catch (err) {
    console.error('Error starting server:', err)
    process.exit(1)
  }
}

start()