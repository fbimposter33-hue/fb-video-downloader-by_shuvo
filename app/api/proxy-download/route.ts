import { type NextRequest, NextResponse } from "next/server"

export const runtime = "nodejs"
export const maxDuration = 60

// Only media hosts our download API hands out may be proxied (no open proxy).
function isAllowedHost(host: string): boolean {
  return (
    host === "ssscdn.io" ||
    host.endsWith(".ssscdn.io") ||
    host.endsWith(".fbcdn.net") ||
    host === "shuvo-api-eaq5.onrender.com"
  )
}

export async function GET(request: NextRequest) {
  const videoUrl = request.nextUrl.searchParams.get("url")
  const rawName = request.nextUrl.searchParams.get("filename") || "facebook-video.mp4"
  const filename = rawName.replace(/[^\w.-]+/g, "-").slice(0, 80) || "facebook-video.mp4"

  if (!videoUrl) {
    return NextResponse.json({ error: "Video URL is required" }, { status: 400 })
  }

  let target: URL
  try {
    target = new URL(videoUrl)
  } catch {
    return NextResponse.json({ error: "Invalid video URL" }, { status: 400 })
  }
  if (target.protocol !== "https:" || !isAllowedHost(target.hostname)) {
    return NextResponse.json({ error: "Invalid video URL" }, { status: 400 })
  }

  // ssscdn.io is unreachable from some networks directly; SHUVO API's proxy
  // reaches it and passes Range through (verified 2026-12-25), so stream via it.
  const upstream =
    target.hostname === "ssscdn.io" || target.hostname.endsWith(".ssscdn.io")
      ? `https://shuvo-api-eaq5.onrender.com/api/proxy?url=${encodeURIComponent(videoUrl)}`
      : videoUrl

  try {
    const headers: Record<string, string> = {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      Accept: "video/mp4,video/*,*/*;q=0.9",
    }
    const range = request.headers.get("range")
    if (range) headers.Range = range

    const response = await fetch(upstream, { headers, cache: "no-store" })
    if (!response.ok || !response.body) {
      return NextResponse.json(
        { error: "ডাউনলোড শুরু করা যায়নি। আবার চেষ্টা করুন।" },
        { status: 502 },
      )
    }

    const out = new Headers()
    const type = response.headers.get("content-type")
    out.set("Content-Type", type && type.startsWith("video/") ? type : "video/mp4")
    out.set("Content-Disposition", `attachment; filename="${filename}"`)
    for (const h of ["content-length", "content-range", "accept-ranges"]) {
      const v = response.headers.get(h)
      if (v) out.set(h, v)
    }
    out.set("Cache-Control", "no-cache")

    return new NextResponse(response.body, { status: response.status, headers: out })
  } catch (error) {
    console.error("Proxy download error:", error)
    return NextResponse.json(
      { error: "ডাউনলোড শুরু করা যায়নি। আবার চেষ্টা করুন।" },
      { status: 502 },
    )
  }
}
