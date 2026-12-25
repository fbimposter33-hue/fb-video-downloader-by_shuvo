import { NextResponse } from "next/server"

export const runtime = "nodejs"
export const maxDuration = 30

interface HealthCheck {
  key: string
  status: "healthy" | "unhealthy" | "unknown"
  responseTime?: number
  error?: string
}

async function check(key: string, url: string): Promise<HealthCheck> {
  const start = Date.now()
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    })
    return {
      key,
      status: res.ok ? "healthy" : "unhealthy",
      responseTime: Date.now() - start,
      ...(res.ok ? {} : { error: `HTTP ${res.status}` }),
    }
  } catch (error) {
    return {
      key,
      status: "unhealthy",
      responseTime: Date.now() - start,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

export async function GET() {
  const keys = await Promise.all([
    check(
      "BotzApi",
      "https://host.optikl.ink/download/facebook?url=" +
        encodeURIComponent("https://www.facebook.com/watch/?v=10153231379946729"),
    ),
    check("SHUVO API", "https://shuvo-api-eaq5.onrender.com/health"),
  ])

  const healthy = keys.filter((k) => k.status === "healthy").length
  const overall = healthy === keys.length ? "healthy" : healthy > 0 ? "degraded" : "unhealthy"

  return NextResponse.json({ overall, keys, timestamp: new Date().toISOString() })
}
