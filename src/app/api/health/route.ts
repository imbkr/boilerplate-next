import { NextResponse } from "next/server"
import { checkDatabaseHealth } from "@/lib/database-health"

export async function GET() {
  const dbHealth = await checkDatabaseHealth()

  const status = dbHealth.isHealthy ? 200 : 503

  return NextResponse.json(
    {
      status: dbHealth.isHealthy ? "healthy" : "unhealthy",
      timestamp: new Date().toISOString(),
      database: dbHealth,
    },
    { status }
  )
}
