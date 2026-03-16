import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient
  prismaWalModePromise?: Promise<void>
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

export const enableWalMode = async (): Promise<void> => {
  if (!globalForPrisma.prismaWalModePromise) {
    globalForPrisma.prismaWalModePromise = prisma
      .$queryRawUnsafe('PRAGMA journal_mode = WAL;')
      .then(() => undefined)
      .catch(() => {
        // WAL mode is best-effort; SQLite works fine without it
        globalForPrisma.prismaWalModePromise = Promise.resolve()
      })
  }

  await globalForPrisma.prismaWalModePromise
}

void enableWalMode()
