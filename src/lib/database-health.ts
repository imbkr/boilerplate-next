import { prisma } from "./prisma"

export interface HealthStatus {
  isHealthy: boolean
  latency: number
  error?: string
}

export async function checkDatabaseHealth(): Promise<HealthStatus> {
  const start = Date.now()
  try {
    await prisma.$queryRaw`SELECT 1`
    return { isHealthy: true, latency: Date.now() - start }
  } catch (error) {
    return {
      isHealthy: false,
      latency: Date.now() - start,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}
