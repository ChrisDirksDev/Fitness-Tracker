/**
 * Prisma Client Singleton
 * Ensures only one instance of Prisma Client is created
 * Optimized for serverless environments with connection pooling
 */

import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

// Connection pool configuration for serverless (Supabase)
// Use connection pooling URL for production (Supabase provides this)
// Format: postgresql://user:password@host:port/db?pgbouncer=true&connection_limit=1
const prismaClientOptions = {
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  // For serverless, we want to minimize connections
  // Supabase connection pooler handles the actual pooling
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
};

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient(prismaClientOptions);

// In serverless environments, we don't want to reuse the client across invocations
// but we do want to reuse it within the same invocation
// For Vercel, each function invocation gets a fresh global, so this is safe
if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

// Graceful shutdown for serverless (though Vercel handles this automatically)
if (process.env.NODE_ENV === 'production') {
  // Ensure connections are properly closed
  process.on('beforeExit', async () => {
    await prisma.$disconnect();
  });
}

