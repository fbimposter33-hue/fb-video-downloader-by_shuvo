"use client"

import { Facebook, Instagram, Music2, Youtube, Send } from "lucide-react"
import { DEV_PHOTO_DATA_URI } from "@/lib/dev-photo"

export function MarqueeBand() {
  const items = ["HD Quality", "100% Free", "No Login", "Reels + Videos", "Fast Download", "No Watermark"]
  return (
    <div aria-hidden="true" className="sa-marquee-band overflow-hidden border-b-2 border-[#2E1B33] bg-[#FF2E7E] py-2.5">
      <div className="animate-marquee flex w-max">
        {[0, 1].map((half) => (
          <div key={half} className="flex shrink-0 items-center">
            {items.map((item, i) => (
              <span key={i} className="flex items-center gap-6 pr-6 font-body text-[13px] font-bold tracking-[0.14em] whitespace-nowrap text-white uppercase">
                {item}
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#FFB020]" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

const downloaders = [
  { key: "youtube", name: "YouTube Downloader", tagline: "HD video + MP3, merged in your browser", url: "https://saytd.vercel.app", Icon: Youtube, chip: "bg-[#FF0000]" },
  { key: "tiktok", name: "TikTok Downloader", tagline: "Videos, photos & user videos, no watermark", url: "https://tiktok-web-shuvo.vercel.app", Icon: Music2, chip: "bg-[#2E1B33]" },
  { key: "instagram", name: "Instagram Downloader", tagline: "Reels, photos & carousels in seconds", url: "https://sa-instagram-downloader.vercel.app", Icon: Instagram, chip: "bg-[#E1306C]" },
  { key: "facebook", name: "Facebook Downloader", tagline: "Reels & videos in HD quality", url: null, Icon: Facebook, chip: "bg-[#FF2E7E]" },
] as const

export function MoreDownloaders() {
  return (
    <section data-sa-reveal className="mx-auto w-full max-w-5xl lg:max-w-[1200px] px-4 md:px-6 py-14">
      <div className="text-center space-y-3">
        <span className="sa-badge-pop chip-sticker -rotate-1 bg-[#FFB020] text-[#2E1B33]">More Downloaders</span>
        <h2 className="sa-title font-display font-extrabold text-3xl md:text-5xl text-foreground">Try My Other <span className="text-gradient-pink">Downloaders</span></h2>
        <p className="text-muted-foreground max-w-xl mx-auto">Free tools by Shuvo Ahmed: YouTube, TikTok, Instagram and Facebook, all in one family.</p>
      </div>
      <div data-sa-stagger="pop" className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {downloaders.map(({ key, name, tagline, url, Icon, chip }) => {
          const inner = (
            <>
              {url === null && (
                <span className="sa-badge-pop absolute -top-3 left-1/2 -translate-x-1/2 -rotate-2 rounded-full border-2 border-[#2E1B33] bg-[#FF2E7E] px-3 py-0.5 text-xs font-bold whitespace-nowrap text-white">You are here</span>
              )}
              <div className={`flex h-14 w-14 items-center justify-center rounded-xl border-2 border-[#2E1B33] ${chip}`}>
                <Icon className="h-7 w-7 text-white" />
              </div>
              <h3 className="font-display text-lg font-bold whitespace-nowrap text-foreground lg:text-base xl:text-lg">{name}</h3>
              <p className="text-center text-sm text-muted-foreground">{tagline}</p>
            </>
          )
          const cls = "relative flex flex-col items-center gap-3 rounded-[14px] border-2 border-[#F3E7D3] bg-white p-6 pt-8"
          return url === null ? (
            <div key={key} aria-current="page" className={`${cls} ring-2 ring-[#FF2E7E]`}>{inner}</div>
          ) : (
            <a data-sa-lift key={key} href={url} target="_blank" rel="noopener noreferrer" className={`${cls} shadow-hard-sm transition-shadow duration-300 hover:shadow-hard`}>{inner}</a>
          )
        })}
      </div>
    </section>
  )
}

export function DeveloperSection() {
  return (
    <section data-sa-reveal="wipe" className="mx-auto w-full max-w-5xl lg:max-w-[1200px] px-4 md:px-6 pb-16">
      <div className="rounded-[14px] border-2 border-[#F3E7D3] bg-white p-8 flex flex-col items-center gap-5 text-center md:flex-row md:text-left">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={DEV_PHOTO_DATA_URI}
          alt="Shuvo Ahmed"
          width={80}
          height={80}
          className="sa-badge-pop h-20 w-20 shrink-0 rounded-[14px] border-2 border-[#2E1B33] object-cover"
        />
        <div className="flex-1 space-y-1.5">
          <p className="font-body text-xs font-bold tracking-[0.16em] text-[#FF2E7E] uppercase">Developer</p>
          <h2 className="font-display text-2xl font-extrabold text-foreground md:text-3xl">Shuvo Ahmed</h2>
          <p className="text-sm text-muted-foreground md:text-base">Building free downloader tools and SHUVO Kids VPS for Bangladesh. Questions or feedback? Message me on Telegram.</p>
        </div>
        <a href="https://t.me/shuvon1ss" target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-2 rounded-full border-2 border-[#2E1B33] bg-[#2E1B33] px-5 py-3 font-body text-sm font-bold text-white shadow-[3px_3px_0_0_#FF2E7E] transition-all hover:-translate-y-0.5 hover:shadow-[5px_5px_0_0_#FF2E7E]">
          <Send className="h-4 w-4" /> @shuvon1ss
        </a>
      </div>
    </section>
  )
}
