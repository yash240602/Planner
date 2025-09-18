// Mock Prisma client for development
export const prisma = {
  user: {
    findUnique: async (params: any) => {
      // Mock user data
      if (params.where.email === 'test@example.com') {
        return {
          id: 'user-123',
          name: 'Test User',
          email: 'test@example.com',
          password: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.s5uO.G', // 'password123'
          timezone: 'Asia/Kolkata',
          createdAt: new Date(),
        };
      }
      return null;
    },
    create: async (params: any) => {
      return {
        id: 'user-' + Date.now(),
        ...params.data,
        createdAt: new Date(),
      };
    },
  },
};