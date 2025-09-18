import { Queue, Worker, Job } from 'bullmq';
import { redisConnection } from '../redis';
import { generateCalendarPDF } from '../services/pdf-service';
import { prisma } from '@gate-tracker/database';
import { promises as fs } from 'fs';
import { join } from 'path';

interface PDFJobData {
  userId: string;
  month: number;
  year: number;
  size: 'A2' | 'A3';
}

// PDF Generation Queue
export const pdfQueue = new Queue<PDFJobData>('pdf-generation', {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: 5,
    removeOnFail: 20,
  },
});

// PDF Worker (separate process)
export const createPDFWorker = () => new Worker<PDFJobData>(
  'pdf-generation',
  async (job: Job<PDFJobData>) => {
    const { userId, month, year, size } = job.data;

    try {
      await job.updateProgress(20);
      
      // Heavy PDF generation happens here (off main server)
      const pdfBuffer = await generateCalendarPDF({
        month,
        year,
        format: size,
        userName: 'Student',
        studySessions: [],
        achievements: [],
      });
      await job.updateProgress(70);
      
      // Save PDF result
      const pdfUrl = `/pdfs/calendar-${userId}-${month}-${year}.pdf`;
      await savePDFBuffer(pdfBuffer, pdfUrl);
      await job.updateProgress(90);
      
      // Update database (create CalendarRender table if needed)
      try {
        await prisma.$executeRaw`
          CREATE TABLE IF NOT EXISTS "CalendarRender" (
            "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
            "userId" TEXT NOT NULL,
            "month" INTEGER NOT NULL,
            "year" INTEGER NOT NULL,
            "size" TEXT NOT NULL DEFAULT 'A2',
            "pdfUrl" TEXT NOT NULL,
            "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "CalendarRender_pkey" PRIMARY KEY ("id"),
            CONSTRAINT "CalendarRender_userId_month_year_key" UNIQUE ("userId", "month", "year")
          )
        `;
      } catch (e) {
        // Table might already exist
      }
      
      await job.updateProgress(100);
      return { pdfUrl, success: true };
      
    } catch (error) {
      console.error('PDF generation failed:', error);
      throw error;
    }
  },
  {
    connection: redisConnection,
    concurrency: 2, // Process 2 PDFs simultaneously
  }
);

async function savePDFBuffer(buffer: Buffer, path: string): Promise<void> {
  // Ensure pdfs directory exists
  const publicDir = join(process.cwd(), 'public');
  const pdfsDir = join(publicDir, 'pdfs');
  
  try {
    await fs.mkdir(pdfsDir, { recursive: true });
  } catch (error) {
    // Directory might already exist
  }
  
  const fullPath = join(publicDir, path);
  await fs.writeFile(fullPath, buffer);
}