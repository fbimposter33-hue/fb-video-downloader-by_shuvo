import { type NextRequest, NextResponse } from "next/server"
import { isValidFacebookUrl } from "@/lib/utils"
import {
  isAllowedMediaHost,
  openMedia,
  resolveFacebookVideo,
  type OpenedMedia,
} from "@/lib/facebook-resolve"

export const runtime = "nodejs"
export const maxDuration = 60

const ERR_BN = "ডাউনলোড শুরু করা যায়নি। আবার চেষ্টা করুন।"

// Try the given media URL; if its token expired (upstream JSON error),
// re-resolve the original Facebook URL for a fresh link of the same
// quality (or any quality) and try that. Only verified MP4 streams pass.
async function openWithFallback(
  videoUrl: string,
  src: string | null,
  quality: string | null,
  range: string | null,
): Promise<OpenedMedia | null> {
  const first = await openMedia(videoUrl, range)
  if (first) return first
  // A ranged retry against a fresh full stream is still fine: openMedia
  // without range if the ranged attempt failed.
  if (range) {
    const retry = await openMedia(videoUrl, null)
    if (retry) return retry
  }
  if (!src || !isValidFacebookUrl(src)) return null
  const fresh = await resolveFacebookVideo(src)
  if (!fresh) return null
  const candidates = [
    ...fresh.medias.filter((m) => quality && m.quality === quality),
    ...fresh.medias.filter((m) => !quality || m.quality !== quality),
  ]
  for (const m of candidates) {
    if (m.url === videoUrl) continue
    const opened = await openMedia(m.url, range)
    if (opened) return opened
  }
  return null
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const videoUrl = params.get("url")
  const src = params.get("src")
  const quality = params.get("quality")
  const checkOnly = params.get("check") === "1"
  const rawName = params.get("filename") || "facebook-video.mp4"
  let filename = rawName.replace(/[^\w.-]+/g, "-").slice(0, 80) || "facebook-video.mp4"
  if (!filename.toLowerCase().endsWith(".mp4")) filename += ".mp4"

  if (!videoUrl) {
    return NextResponse.json({ error: "Video URL is required" }, { status: 400 })
  }
  let target: URL
  try {
    target = new URL(videoUrl)
  } catch {
    return NextResponse.json({ error: "Invalid video URL" }, { status: 400 })
  }
  if (target.protocol !== "https:" || !isAllowedMediaHost(target.hostname)) {
    return NextResponse.json({ error: "Invalid video URL" }, { status: 400 })
  }

  try {
    const range = checkOnly ? "bytes=0-1023" : request.headers.get("range")
    const opened = await openWithFallback(videoUrl, src, quality, range)
    if (!opened) {
      // JSON error WITHOUT Content-Disposition — client preflight shows a
      // Bengali message instead of the browser saving a .mp4.json file.
      return NextResponse.json({ error: ERR_BN }, { status: 502 })
    }

    if (checkOnly) {
      await opened.reader.cancel().catch(() => {})
      return NextResponse.json({ ok: true })
    }

    const { response, firstChunk, reader } = opened
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(firstChunk)
      },
      async pull(controller) {
        try {
          const { value, done } = await reader.read()
          if (done) controller.close()
          else controller.enqueue(value)
        } catch (e) {
          controller.error(e)
        }
      },
      cancel() {
        return reader.cancel().catch(() => {})
      },
    })

    const out = new Headers()
    out.set("Content-Type", "video/mp4")
    out.set("Content-Disposition", `attachment; filename="${filename}"`)
    // Only forward length/range headers when upstream honoured the range;
    // firstChunk is already consumed but still part of the stream above.
    for (const h of ["content-length", "content-range", "accept-ranges"]) {
      const v = response.headers.get(h)
      if (v) out.set(h, v)
    }
    out.set("Cache-Control", "no-cache")

    return new NextResponse(stream, { status: response.status, headers: out })
  } catch (error) {
    console.error("Proxy download error:", error)
    return NextResponse.json({ error: ERR_BN }, { status: 502 })
  }
}
