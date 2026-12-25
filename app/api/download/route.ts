import { type NextRequest, NextResponse } from "next/server"
import { isValidFacebookUrl } from "@/lib/utils"
import {
  resolveFacebookVideo,
  type FacebookVideoData,
} from "@/lib/facebook-resolve"

export const runtime = "nodejs"
export const maxDuration = 60

interface ApiResponse {
  success: boolean
  data?: FacebookVideoData
  error?: string
  keyUsed?: string
}

const ERR_NOT_FOUND =
  "ভিডিওটা পাওয়া যায়নি। লিংকটা ঠিক আছে কিনা আর ভিডিওটা পাবলিক কিনা দেখে আবার চেষ্টা করুন।"
const ERR_INVALID = "সঠিক Facebook ভিডিওর লিংক দিন।"

export async function POST(request: NextRequest): Promise<NextResponse<ApiResponse>> {
  try {
    const body = await request.json().catch(() => null)
    const url = typeof body?.url === "string" ? body.url.trim() : ""

    if (!url || !isValidFacebookUrl(url)) {
      return NextResponse.json({ success: false, error: ERR_INVALID }, { status: 400 })
    }

    // Only validated (real MP4) HD/SD links are returned; expired-token
    // links that upstream answers with JSON are dropped/backfilled.
    const data = await resolveFacebookVideo(url)
    if (!data) {
      return NextResponse.json({ success: false, error: ERR_NOT_FOUND }, { status: 502 })
    }

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("[API] Unexpected error:", error)
    return NextResponse.json({ success: false, error: ERR_NOT_FOUND }, { status: 502 })
  }
}
