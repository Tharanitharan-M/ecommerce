import { PrismaClient } from '@prisma/client'

// In development Next.js hot-reloads the module on every change, which
// would create a new PrismaClient on every reload and exhaust the
// connection pool quickly. Storing it on globalThis prevents that.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === 'development'
        ? ['query', 'warn', 'error']
        : ['warn', 'error'],
  })

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}
