// Shared Facebook video resolution + media validation.
// BotzApi primary, SHUVO API fallback. Media URLs (ssscdn tokens) expire
// quickly and upstream then returns a JSON error with HTTP 200 — so every
// URL is validated by peeking at the first bytes (must be an MP4 ftyp box)
// before it is offered or streamed. Never trust content-type alone:
// the SHUVO proxy labels real MP4s application/octet-stream.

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

const TIMEOUT_MS = 15_000
const PROBE_TIMEOUT_MS = 8_000
const BOTZ_API = "https://host.optikl.ink/download/facebook"
const SHUVO_API = "https://shuvo-api-eaq5.onrender.com/api/facebook"
export const SHUVO_PROXY = "https://shuvo-api-eaq5.onrender.com/api/proxy"

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"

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

// Hard deadline: AbortSignal alone has let slow upstream bodies hang the
// whole request, so race every upstream operation against a timer.
function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([
    p,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), ms)),
  ])
}

async function fetchJson(url: string): Promise<any | null> {
  const work = (async () => {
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
  })()
  return withTimeout(work, TIMEOUT_MS + 2_000)
}

// ssscdn.io is unreachable from some networks directly; SHUVO API's proxy
// reaches it (verified 2026-12-25), so stream/probe ssscdn via it.
export function upstreamFor(videoUrl: string): string {
  try {
    const host = new URL(videoUrl).hostname
    if (host === "ssscdn.io" || host.endsWith(".ssscdn.io")) {
      return `${SHUVO_PROXY}?url=${encodeURIComponent(videoUrl)}`
    }
  } catch {}
  return videoUrl
}

export function isAllowedMediaHost(host: string): boolean {
  return (
    host === "ssscdn.io" ||
    host.endsWith(".ssscdn.io") ||
    host.endsWith(".fbcdn.net") ||
    host === "shuvo-api-eaq5.onrender.com"
  )
}

function looksLikeMp4(bytes: Uint8Array): boolean {
  // MP4: 4-byte box size, then "ftyp"
  return (
    bytes.length >= 8 &&
    bytes[4] === 0x66 && // f
    bytes[5] === 0x74 && // t
    bytes[6] === 0x79 && // y
    bytes[7] === 0x70 // p
  )
}

export interface OpenedMedia {
  response: Response
  firstChunk: Uint8Array
  reader: ReadableStreamDefaultReader<Uint8Array>
}

// Fetch a media URL and verify the first bytes are really MP4.
// Returns null on HTTP error, JSON/text error body, or timeout.
export async function openMedia(
  videoUrl: string,
  range?: string | null,
): Promise<OpenedMedia | null> {
  const work = openMediaInner(videoUrl, range)
  const opened = await withTimeout(work, PROBE_TIMEOUT_MS + 2_000)
  if (!opened) {
    // If the inner fetch eventually lands, don't leak its stream.
    work.then((o) => o?.reader.cancel().catch(() => {})).catch(() => {})
    return null
  }
  return opened
}

async function openMediaInner(
  videoUrl: string,
  range?: string | null,
): Promise<OpenedMedia | null> {
  try {
    const headers: Record<string, string> = {
      "User-Agent": UA,
      Accept: "video/mp4,video/*,*/*;q=0.9",
    }
    if (range) headers.Range = range
    const response = await fetch(upstreamFor(videoUrl), {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    })
    if (!response.ok || !response.body) return null
    const type = (response.headers.get("content-type") || "").toLowerCase()
    if (type.includes("json") || type.startsWith("text/")) {
      await response.body.cancel().catch(() => {})
      return null
    }
    const reader = response.body.getReader()
    const { value, done } = await reader.read()
    if (done || !value || !looksLikeMp4(value)) {
      await reader.cancel().catch(() => {})
      return null
    }
    return { response, firstChunk: value, reader }
  } catch {
    return null
  }
}

export async function isValidMedia(videoUrl: string): Promise<boolean> {
  const opened = await openMedia(videoUrl, "bytes=0-1023")
  if (!opened) return false
  await opened.reader.cancel().catch(() => {})
  return true
}

// BotzApi sends the thumbnail in `image` as a base64-encoded URL
// (https://ssscdn.io/getmyfb/p/<base64 fbcdn jpg>), not a `thumbnail` field.
function botzThumbnail(d: any): string {
  const raw = typeof d?.image === "string" ? d.image.trim() : ""
  if (!raw) return typeof d?.thumbnail === "string" ? d.thumbnail : ""
  if (raw.startsWith("http")) return raw
  try {
    const decoded = Buffer.from(raw, "base64").toString("utf8").trim()
    return decoded.startsWith("http") ? decoded : ""
  } catch {
    return ""
  }
}

// Primary: BotzApi (host.optikl.ink) — returns { success, id, title, sd, hd, image }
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
    thumbnail: botzThumbnail(d),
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

// Resolve a Facebook URL to validated medias only. Both sources are queried
// in parallel (sequential fallback could exceed 60s when upstream is slow);
// invalid/expired HD or SD links are dropped, backfilled from the other
// source. BotzApi wins per quality when both validate.
export async function resolveFacebookVideo(
  url: string,
): Promise<FacebookVideoData | null> {
  const [botz, shuvo] = await Promise.all([fromBotzApi(url), fromShuvoApi(url)])
  const data = botz ?? shuvo
  if (!data) return null
  if (!data.thumbnail) data.thumbnail = shuvo?.thumbnail || botz?.thumbnail || ""

  const candidates: FacebookMedia[] = []
  const seenUrl = new Set<string>()
  for (const m of [...(botz?.medias ?? []), ...(shuvo?.medias ?? [])]) {
    if (seenUrl.has(m.url)) continue
    seenUrl.add(m.url)
    candidates.push(m)
  }
  const validated = await Promise.all(
    candidates.map(async (m) => ((await isValidMedia(m.url)) ? m : null)),
  )
  const ok = validated.filter((m): m is FacebookMedia => m !== null)

  const medias: FacebookMedia[] = []
  for (const m of ok) {
    if (!medias.some((x) => x.quality === m.quality)) medias.push(m)
  }
  if (!medias.length) return null
  // HD first, then SD, then anything else
  const rank = (q: string) => (q === "HD" ? 0 : q === "SD" ? 1 : 2)
  medias.sort((a, b) => rank(a.quality) - rank(b.quality))
  data.medias = medias
  return data
}
