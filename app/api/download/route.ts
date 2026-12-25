import { type NextRequest, NextResponse } from "next/server"
import { isValidFacebookUrl } from "@/lib/utils"

export const runtime = "nodejs"
export const maxDuration = 60

export interface FacebookMedia {
  url: string
  quality: string
  extension: string
  size: number
  formattedSize: string
  videoAvailable: boolean
  audioAvailable: boolean
  chunked: boolean
  cached: boolean
}

export interface FacebookVideoData {
  url: string
  title: string
  thumbnail: string
  duration: string
  source: string
  medias: FacebookMedia[]
  sid: string | null
}

interface ApiResponse {
  success: boolean
  data?: FacebookVideoData
  error?: string
  keyUsed?: string
}

const TIMEOUT_MS = 25_000
const BOTZ_API = "https://host.optikl.ink/download/facebook"
const SHUVO_API = "https://shuvo-api-eaq5.onrender.com/api/facebook"

const ERR_NOT_FOUND =
  "ভিডিওটা পাওয়া যায়নি। লিংকটা ঠিক আছে কিনা আর ভিডিওটা পাবলিক কিনা দেখে আবার চেষ্টা করুন।"
const ERR_INVALID = "সঠিক Facebook ভিডিওর লিংক দিন।"

function media(url: string, quality: string): FacebookMedia {
  return {
    url,
    quality,
    extension: "mp4",
    size: 0,
    formattedSize: "Unknown",
    videoAvailable: true,
    audioAvailable: true,
    chunked: false,
    cached: false,
  }
}

async function fetchJson(url: string): Promise<any | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

// Primary: BotzApi (host.optikl.ink) — returns { success, id, title, sd, hd }
async function fromBotzApi(url: string): Promise<FacebookVideoData | null> {
  const d = await fetchJson(`${BOTZ_API}?url=${encodeURIComponent(url)}`)
  if (!d?.success || d.is_photo) return null
  const medias: FacebookMedia[] = []
  if (typeof d.hd === "string" && d.hd.startsWith("http")) medias.push(media(d.hd, "HD"))
  if (typeof d.sd === "string" && d.sd.startsWith("http") && d.sd !== d.hd)
    medias.push(media(d.sd, "SD"))
  if (!medias.length) return null
  return {
    url,
    title: d.title || "Facebook Video",
    thumbnail: d.thumbnail || "",
    duration: "Unknown",
    source: "Facebook",
    medias,
    sid: d.id ? String(d.id) : null,
  }
}

// Fallback: SHUVO API — returns { status, title, duration, thumbnail, formats[] }
async function fromShuvoApi(url: string): Promise<FacebookVideoData | null> {
  const d = await fetchJson(`${SHUVO_API}?url=${encodeURIComponent(url)}`)
  if (!d?.status) return null
  const seen = new Set<string>()
  const medias: FacebookMedia[] = []
  for (const f of Array.isArray(d.formats) ? d.formats : []) {
    if (!f?.url || typeof f.url !== "string" || seen.has(f.url)) continue
    if (f.type && f.type !== "video+audio") continue
    seen.add(f.url)
    medias.push(media(f.url, String(f.quality || "HD").toUpperCase()))
  }
  if (!medias.length && typeof d.download_url === "string")
    medias.push(media(d.download_url, "HD"))
  if (!medias.length) return null
  return {
    url,
    title: d.title || "Facebook Video",
    thumbnail: d.thumbnail || "",
    duration: d.duration ? `${Math.round(d.duration)}s` : "Unknown",
    source: "Facebook",
    medias,
    sid: d.id ? String(d.id) : null,
  }
}

export async function POST(request: NextRequest): Promise<NextResponse<ApiResponse>> {
  try {
    const body = await request.json().catch(() => null)
    const url = typeof body?.url === "string" ? body.url.trim() : ""

    if (!url || !isValidFacebookUrl(url)) {
      return NextResponse.json({ success: false, error: ERR_INVALID }, { status: 400 })
    }

    const data = (await fromBotzApi(url)) ?? (await fromShuvoApi(url))
    if (!data) {
      return NextResponse.json({ success: false, error: ERR_NOT_FOUND }, { status: 502 })
    }

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("[API] Unexpected error:", error)
    return NextResponse.json({ success: false, error: ERR_NOT_FOUND }, { status: 502 })
  }
}
