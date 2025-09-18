import { prisma } from '@gate-tracker/database'

export default async () => {
  // Clean up and disconnect
  await prisma.$disconnect()
  console.log('✅ Test database cleanup complete')
}