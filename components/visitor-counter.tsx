"use client"

import { useEffect, useState } from "react"

/* Visitor counter: total pill in footer.
   No backend of our own: counts live in the free Abacus counter API.
   Counted once per device (localStorage flag): first visit /hit, later /get.
   If the API is unreachable the pill simply stays hidden. Never faked. */
const API = "https://abacus.jasoncameron.dev"
const NS = "sa-fb-downloader-20261225"
const KEY = "sa_fb_visitor_counted"
const DIG = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"]

function bn(n: number) {
  return String(n).replace(/[0-9]/g, (d) => DIG[Number(d)])
}

export function VisitorCounter() {
  const [count, setCount] = useState<number | null>(null)
  const [shown, setShown] = useState(0)

  useEffect(() => {
    let cancelled = false
    let counted = false
    try {
      counted = localStorage.getItem(KEY) === "1"
    } catch {
      /* storage blocked: still read the real count */
    }
    const ctl = "AbortController" in window ? new AbortController() : null
    const timer = ctl ? setTimeout(() => ctl.abort(), 4500) : undefined
    fetch(`${API}${counted ? "/get/" : "/hit/"}${NS}/total-visitors`, {
      cache: "no-store",
      signal: ctl?.signal,
    })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status))
        return r.json()
      })
      .then((j) => {
        if (!j || typeof j.value !== "number" || j.value < 1) throw new Error("bad")
        if (!counted) {
          try {
            localStorage.setItem(KEY, "1")
          } catch {
            /* ignore */
          }
        }
        if (!cancelled) setCount(j.value)
      })
      .catch(() => {
        /* stay hidden */
      })
      .finally(() => clearTimeout(timer))
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    if (count === null) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(count)
      return
    }
    let raf = 0
    const start = performance.now()
    const dur = 900
    const step = (ts: number) => {
      const p = Math.min((ts - start) / dur, 1)
      setShown(Math.round(count * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [count])

  if (count === null) return null

  return (
    <span className="inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-[#FBF8F1]/30 bg-[#FF2E7E] px-3.5 py-1.5 text-sm font-bold text-white shadow-[3px_3px_0_rgba(0,0,0,0.35)]">
      মোট ভিজিটর <b className="text-[#FFB020] tabular-nums">{bn(shown)}</b>
    </span>
  )
}
