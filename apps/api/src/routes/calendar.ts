import { FastifyInstance } from 'fastify'
import { prisma } from '@gate-tracker/database'
import { CalendarPdfSchema, formatISTDate, getISTDate } from '@gate-tracker/shared'
import { generateCalendarPDF } from '../services/pdf-service'
import { NotFoundError } from '../utils/error-handler'
import { pdfQueue } from '../queues/pdf-queue'

export async function calendarRoutes(fastify: FastifyInstance) {
  // Generate calendar PDF (async with queue)
  fastify.post('/generate', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    const body = CalendarPdfSchema.parse(request.body)
    
    try {
      // Add job to queue (returns immediately)
      const job = await pdfQueue.add('generate-pdf', {
        userId,
        month: body.month,
        year: body.year,
        size: body.format
      });

      // Return job ID for tracking
      reply.code(202).send({
        success: true,
        jobId: job.id,
        message: 'PDF generation started',
        statusUrl: `/api/calendar/status/${job.id}`
      });
    } catch (error) {
      console.error('PDF queue error:', error);
      reply.code(500).send({ error: 'Failed to start PDF generation' });
    }
  })

  // Status endpoint for job tracking
  fastify.get('/status/:jobId', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const { jobId } = request.params as any;

    try {
      const job = await pdfQueue.getJob(jobId);
      if (!job) {
        return reply.code(404).send({ error: 'Job not found' });
      }

      const state = await job.getState();
      const progress = job.progress;

      if (state === 'completed') {
        const result = job.returnvalue;
        return reply.send({
          status: 'completed',
          progress: 100,
          pdfUrl: result.pdfUrl
        });
      }

      reply.send({
        status: state,
        progress
      });
    } catch (error) {
      console.error('Job status error:', error);
      reply.code(500).send({ error: 'Failed to get job status' });
    }
  })

  // Legacy synchronous endpoint for immediate small PDFs
  fastify.post('/generate-sync', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    const body = CalendarPdfSchema.parse(request.body)
    
    // Check if PDF already exists
    const existingPdf = await prisma.calendarPdf.findUnique({
      where: {
        userId_month_year_format: {
          userId,
          month: body.month,
          year: body.year,
          format: body.format,
        }
      }
    })
    
    if (existingPdf) {
      return reply.send({
        success: true,
        data: {
          pdfUrl: existingPdf.pdfUrl,
          cached: true,
        },
        message: 'Calendar PDF retrieved from cache'
      })
    }
    
    // Get study sessions for the month
    const startDate = new Date(body.year, body.month - 1, 1)
    const endDate = new Date(body.year, body.month, 0)
    
    const studySessions = await prisma.studySession.findMany({
      where: {
        userId,
        date: {
          gte: startDate,
          lte: endDate,
        }
      },
      orderBy: { date: 'asc' }
    })
    
    // Get achievements for the month
    const achievements = await prisma.achievement.findMany({
      where: {
        userId,
        earnedAt: {
          gte: startDate,
          lte: endDate,
        }
      }
    })
    
    // Get user info
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true }
    })
    
    // Generate PDF
    const pdfBuffer = await generateCalendarPDF({
      month: body.month,
      year: body.year,
      format: body.format,
      userName: user?.name || 'Student',
      studySessions,
      achievements,
    })
    
    // Calculate checksum
    const crypto = require('crypto')
    const checksum = crypto.createHash('md5').update(pdfBuffer).digest('hex')
    
    // Save PDF (in production, upload to cloud storage)
    const fileName = `calendar-${userId}-${body.year}-${body.month}-${body.format}.pdf`
    const pdfUrl = `/uploads/calendars/${fileName}`
    
    // Save to database
    const calendarPdf = await prisma.calendarPdf.create({
      data: {
        userId,
        month: body.month,
        year: body.year,
        format: body.format,
        pdfUrl,
        checksum,
      }
    })
    
    // In production, you would upload to cloud storage here
    // For now, we'll just return the buffer as base64
    const base64Pdf = pdfBuffer.toString('base64')
    
    return reply.send({
      success: true,
      data: {
        pdfUrl,
        base64: base64Pdf,
        checksum,
        cached: false,
      },
      message: 'Calendar PDF generated successfully'
    })
  })
  
  // Get user's calendar PDFs
  fastify.get('/pdfs', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    
    const calendarPdfs = await prisma.calendarPdf.findMany({
      where: { userId },
      orderBy: [
        { year: 'desc' },
        { month: 'desc' },
      ]
    })
    
    return reply.send({
      success: true,
      data: calendarPdfs
    })
  })
  
  // Delete calendar PDF
  fastify.delete('/pdf/:id', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    const { id } = request.params
    
    const deletedPdf = await prisma.calendarPdf.deleteMany({
      where: { id, userId }
    })
    
    if (deletedPdf.count === 0) {
      throw new NotFoundError('Calendar PDF not found')
    }
    
    return reply.send({
      success: true,
      message: 'Calendar PDF deleted successfully'
    })
  })
  
  // Get calendar data for a specific month (for web view)
  fastify.get('/data/:year/:month', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    const { year, month } = request.params
    
    const startDate = new Date(parseInt(year), parseInt(month) - 1, 1)
    const endDate = new Date(parseInt(year), parseInt(month), 0)
    
    const [studySessions, achievements] = await Promise.all([
      prisma.studySession.findMany({
        where: {
          userId,
          date: {
            gte: startDate,
            lte: endDate,
          }
        },
        orderBy: { date: 'asc' }
      }),
      prisma.achievement.findMany({
        where: {
          userId,
          earnedAt: {
            gte: startDate,
            lte: endDate,
          }
        }
      })
    ])
    
    // Create calendar grid
    const daysInMonth = endDate.getDate()
    const firstDayOfWeek = startDate.getDay()
    
    const calendarData = []
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDayOfWeek; i++) {
      calendarData.push(null)
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const currentDate = new Date(parseInt(year), parseInt(month) - 1, day)
      const dateStr = formatISTDate(currentDate)
      
      const daySession = studySessions.find(s => 
        formatISTDate(s.date) === dateStr
      )
      
      const dayAchievements = achievements.filter(a => 
        formatISTDate(a.earnedAt) === dateStr
      )
      
      calendarData.push({
        day,
        date: currentDate,
        session: daySession,
        achievements: dayAchievements,
        hasStudy: !!daySession,
        studyBlocks: daySession?.studyBlocks || 0,
        dailyWin: daySession?.dailyWin,
      })
    }
    
    return reply.send({
      success: true,
      data: {
        year: parseInt(year),
        month: parseInt(month),
        daysInMonth,
        firstDayOfWeek,
        calendarData,
        stats: {
          totalStudyDays: studySessions.length,
          totalStudyBlocks: studySessions.reduce((sum, s) => sum + s.studyBlocks, 0),
          totalAchievements: achievements.length,
          averageBlocksPerDay: studySessions.length > 0 
            ? Math.round(studySessions.reduce((sum, s) => sum + s.studyBlocks, 0) / studySessions.length)
            : 0,
        }
      }
    })
  })
}