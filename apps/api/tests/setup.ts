import { prisma } from '@gate-tracker/database'

// Set test environment
process.env.NODE_ENV = 'test'
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/gate_tracker_test'
process.env.REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379'
process.env.JWT_SECRET = 'test-secret-key'
process.env.GIRLFRIEND_SECRET = 'test-girlfriend-secret'

// Clean up database before each test
beforeEach(async () => {
  // Clean up in reverse order of dependencies
  await prisma.calendarPdf.deleteMany()
  await prisma.achievement.deleteMany()
  await prisma.sharedProgress.deleteMany()
  await prisma.spacedReview.deleteMany()
  await prisma.studySession.deleteMany()
  await prisma.user.deleteMany()
})