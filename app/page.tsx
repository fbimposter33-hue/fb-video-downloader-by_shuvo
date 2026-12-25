"use client"

import { useState, useEffect } from "react"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { SideMenu } from "@/components/side-menu"
import { ProfileModal } from "@/components/profile-modal"
import { LoadingBar } from "@/components/loading-bar"
import { UrlInput } from "@/components/url-input"
import { VideoPreview } from "@/components/video-preview"
import { Notification, type NotificationType } from "@/components/notification"
import { HelpPage } from "@/components/pages/help-page"
import { AboutPage } from "@/components/pages/about-page"
import { ContactPage } from "@/components/pages/contact-page"
import { PrivacyPolicyPage } from "@/components/pages/privacy-policy-page"
import { TermsPage } from "@/components/pages/terms-page"
import { DisclaimerPage } from "@/components/pages/disclaimer-page"
import { DownloadsPage } from "@/components/pages/downloads-page"
import { Download, ArrowUp, Zap, Shield } from "lucide-react"
import { MarqueeBand, MoreDownloaders, DeveloperSection } from "@/components/more-downloaders"
import { Button } from "@/components/ui/button"
import { downloadFacebookVideo, type FacebookVideoData, type FacebookMedia } from "@/lib/facebook-api"
import { isValidFacebookUrl } from "@/lib/utils"

interface NotificationState {
  isVisible: boolean
  type: NotificationType
  title: string
  message: string
}

export default function HomePage() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [currentPage, setCurrentPage] = useState("home")
  const [showScrollTop, setShowScrollTop] = useState(false)

  // Download system state
  const [url, setUrl] = useState("")
  const [isDownloading, setIsDownloading] = useState(false)
  const [videoData, setVideoData] = useState<FacebookVideoData | null>(null)
  const [notification, setNotification] = useState<NotificationState>({
    isVisible: false,
    type: "success",
    title: "",
    message: "",
  })

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400)
    }

    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  const showNotification = (type: NotificationType, title: string, message: string) => {
    setNotification({
      isVisible: true,
      type,
      title,
      message,
    })
  }

  const hideNotification = () => {
    setNotification((prev) => ({ ...prev, isVisible: false }))
  }

  const handleNavigation = (page: string) => {
    setIsLoading(true)
    setTimeout(() => {
      setCurrentPage(page)
      setIsLoading(false)
      window.scrollTo({ top: 0, behavior: "smooth" })
    }, 800)
  }

  const handleDownloadRequest = async () => {
    if (!url.trim()) {
      showNotification("warning", "URL Required", "Please enter a Facebook video URL")
      return
    }

    if (!isValidFacebookUrl(url)) {
      showNotification("error", "Invalid URL", "Please enter a valid Facebook video URL")
      return
    }

    setIsDownloading(true)
    setVideoData(null)

    try {
      const data = await downloadFacebookVideo(url)
      setVideoData(data)
      showNotification("success", "Video Found!", "Your Facebook video is ready for download")
    } catch (error) {
      console.error("Download error:", error)
      showNotification(
        "error",
        "Download Failed",
        error instanceof Error ? error.message : "Failed to fetch Facebook video. Please try again.",
      )
    } finally {
      setIsDownloading(false)
    }
  }

  const handleMediaDownload = async (media: FacebookMedia) => {
    try {
      // Create filename with quality indicator
      const filename = `facebook-video-${media.quality.toLowerCase()}.${media.extension}`

      // Proxy validates the media is a real MP4 (and re-resolves a fresh
      // link if the token expired). src+quality let it fall back.
      const proxyParams = new URLSearchParams({
        url: media.url,
        filename,
        src: videoData?.url || url,
        quality: media.quality,
      })
      const proxyUrl = `/api/proxy-download?${proxyParams.toString()}`

      // Preflight: never let the browser save a JSON error as a file.
      const check = await fetch(`${proxyUrl}&check=1`)
      if (!check.ok) {
        showNotification(
          "error",
          "ডাউনলোড হয়নি",
          "ভিডিওটা এখন নামানো যাচ্ছে না। আবার চেষ্টা করুন, বা অন্য quality বেছে নিন।",
        )
        return
      }

      // Create download link using our proxy
      const link = document.createElement("a")
      link.href = proxyUrl
      link.download = filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      showNotification("success", "Download Started", `Your ${media.extension.toUpperCase()} file download has started`)
    } catch (error) {
      console.error("Download error:", error)
      showNotification(
        "error",
        "ডাউনলোড হয়নি",
        "ভিডিওটা এখন নামানো যাচ্ছে না। আবার চেষ্টা করুন।",
      )
    }
  }

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const renderCurrentPage = () => {
    switch (currentPage) {
      case "help":
        return <HelpPage onBack={() => handleNavigation("home")} />
      case "about":
        return <AboutPage onBack={() => handleNavigation("home")} />
      case "contact":
        return <ContactPage onBack={() => handleNavigation("home")} />
      case "privacy":
        return <PrivacyPolicyPage onBack={() => handleNavigation("home")} />
      case "terms":
        return <TermsPage onBack={() => handleNavigation("home")} />
      case "disclaimer":
        return <DisclaimerPage onBack={() => handleNavigation("home")} />
      case "downloads":
        return <DownloadsPage />
      default:
        return (
          <>
            <MarqueeBand />

            <main className="container mx-auto px-4 md:px-6 py-8">
              <div className="text-center space-y-8">
                <div className="space-y-5 pt-4 md:pt-8">
                  <span className="sa-hero-badge chip-sticker -rotate-1 bg-white text-foreground">
                    Free Facebook &amp; Reels Downloader
                  </span>
                  <h1 className="font-display font-extrabold text-5xl md:text-7xl leading-[1.04] text-foreground text-balance sa-hero-title">
                    Download Facebook <span className="text-gradient-pink">Videos</span> in HD
                  </h1>
                  <p
                    className="sa-hero-sub font-body text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto text-pretty"
                  >
                    Paste any Facebook video or reel link and save it in high quality. Fast, free, and no login needed.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2.5">
                    <span className="sa-chip-bob chip-sticker bg-[#FFE3EF]" style={{ animationDelay: "0.95s, 2.05s" }}>HD Quality</span>
                    <span className="sa-chip-bob chip-sticker rotate-1 bg-[#FFEFC7]" style={{ animationDelay: "1.05s, 2.2s" }}>100% Free</span>
                    <span className="sa-chip-bob chip-sticker -rotate-1 bg-[#D9F8E6]" style={{ animationDelay: "1.15s, 2.35s" }}>No Login</span>
                    <span className="sa-chip-bob chip-sticker rotate-1 bg-[#2E1B33] text-white" style={{ animationDelay: "1.25s, 2.5s" }}>Reels + Videos</span>
                  </div>
                </div>

                <div
                  className="sa-hero-form max-w-3xl mx-auto rounded-[14px] border-2 border-[#F3E7D3] bg-white p-6 md:p-9"
                >
                  <div className="space-y-6">
                    <h2 className="font-display font-extrabold text-2xl md:text-3xl text-card-foreground">Paste Facebook URL Below</h2>

                    <div className="space-y-4">
                      <UrlInput
                        value={url}
                        onChange={setUrl}
                        onSubmit={handleDownloadRequest}
                        isLoading={isDownloading}
                      />

                      <Button
                        onClick={handleDownloadRequest}
                        disabled={!url.trim() || !isValidFacebookUrl(url) || isDownloading}
                        className={`${isDownloading ? "sa-r4-busy " : ""}sa-shine w-full h-14 md:h-16 rounded-xl border-2 border-[#2E1B33] bg-[#FF2E7E] text-base md:text-lg font-display font-extrabold text-white shadow-hard flex items-center justify-center gap-2 transition-all hover:-translate-y-0.5 hover:shadow-hard-lg disabled:opacity-60`}
                        size="lg"
                      >
                        {isDownloading ? (
                          <>
                            <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                            Processing...
                          </>
                        ) : (
                          <>
                            <Download className="w-5 h-5" />
                            Download Video
                          </>
                        )}
                      </Button>
                    </div>

                    {isDownloading && (
                      <div aria-hidden="true" className="space-y-3 text-left">
                        <div className="sa-r4-skel h-44 w-full" />
                        <div className="sa-r4-skel h-4 w-3/5" />
                        <div className="sa-r4-skel h-12 w-full" />
                        <div className="sa-r4-skel h-12 w-full" />
                      </div>
                    )}

                    {videoData && !isDownloading && (
                      <div className="sa-r4-handoff"><VideoPreview videoData={videoData} onDownload={handleMediaDownload} isDownloading={false} /></div>
                    )}
                  </div>
                </div>

                <div data-sa-reveal className="max-w-5xl lg:max-w-6xl mx-auto mt-16 rounded-[14px] border-2 border-[#F3E7D3] bg-white text-left">
                  <div data-sa-stagger="cycle" className="grid grid-cols-1 md:grid-cols-3 md:divide-x-2 divide-y-2 md:divide-y-0 divide-[#F3E7D3]">
                    {[
                      {
                        icon: Download,
                        title: "High Quality",
                        desc: "Videos save in the best quality Facebook offers for that post, with HD and SD options when both exist.",
                      },
                      {
                        icon: Zap,
                        title: "Fast & Reliable",
                        desc: "Paste a link and the download options appear in seconds. No queue, no waiting room.",
                      },
                      {
                        icon: Shield,
                        title: "Safe & Secure",
                        desc: "No registration and no Facebook login. The link you paste is used only to fetch your video.",
                      },
                    ].map((feature, index) => (
                      <div key={index} className="flex gap-4 p-6">
                        <div className="sa-badge-pop flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-[#2E1B33] bg-[#FF2E7E]">
                          <feature.icon className="w-5 h-5 text-primary-foreground" />
                        </div>
                        <div>
                          <h3 className="font-display font-semibold text-lg text-foreground">{feature.title}</h3>
                          <p className="mt-1 text-muted-foreground text-sm text-pretty">{feature.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <section data-sa-reveal className="mx-auto mt-20 max-w-5xl lg:max-w-6xl">
                <div className="space-y-3 text-center">
                  <span className="sa-badge-pop chip-sticker rotate-1 bg-[#FFB020] text-[#2E1B33]">How It Works</span>
                  <h2 className="sa-title font-display text-3xl font-extrabold text-foreground md:text-5xl">Download in <span className="text-gradient-pink">3 Easy Steps</span></h2>
                </div>
                <ol data-sa-stagger="left" className="mx-auto mt-10 max-w-2xl space-y-0 text-left lg:grid lg:max-w-none lg:grid-cols-3 lg:gap-6">
                  {[
                    { title: "Copy the link", desc: "Open Facebook, tap Share on any video or reel, then tap Copy link." },
                    { title: "Paste it above", desc: "Drop the link into the box at the top of this page and press the Download button." },
                    { title: "Pick your quality", desc: "Choose HD or SD. The MP4 file saves straight to your phone or computer." },
                  ].map((s, i) => (
                    <li key={i} className="flex gap-5 border-b-2 border-[#F3E7D3] py-5 last:border-b-0 lg:flex-col lg:gap-3 lg:rounded-[14px] lg:border-2 lg:bg-white lg:p-6 lg:last:border-b-2">
                      <span className="sa-badge-pop font-display text-4xl font-extrabold leading-none text-[#FF2E7E]">{i + 1}</span>
                      <div>
                        <h3 className="font-display text-lg font-bold text-foreground">{s.title}</h3>
                        <p className="mt-1 text-sm text-muted-foreground">{s.desc}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>

              <section data-sa-reveal className="mx-auto mt-16 max-w-5xl lg:max-w-6xl">
                <div data-sa-stagger="pop" className="grid grid-cols-2 gap-4 rounded-[14px] border-2 border-[#2E1B33] bg-[#2E1B33] px-6 py-8 md:grid-cols-4">
                  {[
                    { value: "HD", label: "Max Quality" },
                    { value: "100%", label: "Free Forever" },
                    { value: "0", label: "Login Needed" },
                    { value: "MP4", label: "Video Format" },
                  ].map((stat, i) => (
                    <div key={i} className="text-center">
                      <div data-sa-count={stat.value === "100%" ? 100 : undefined} data-sa-suffix={stat.value === "100%" ? "%" : undefined} className="font-display text-3xl font-extrabold text-[#FFB020] md:text-4xl">{stat.value}</div>
                      <div className="mt-1 font-body text-xs font-bold tracking-[0.14em] text-white/70 uppercase">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </section>
            </main>

            <MoreDownloaders />
            <DeveloperSection />

            <Footer onNavigate={handleNavigation} />
          </>
        )
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <LoadingBar isLoading={isLoading} />

      <Header
        onMenuClick={() => setIsMenuOpen(true)}
        onProfileClick={() => setIsProfileOpen(true)}
        onNavigate={handleNavigation}
      />

      <SideMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} onNavigate={handleNavigation} />

      <ProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />

      <Notification
        type={notification.type}
        title={notification.title}
        message={notification.message}
        isVisible={notification.isVisible}
        onClose={hideNotification}
      />

      {renderCurrentPage()}

      {showScrollTop && (
        <Button
          className="fixed bottom-6 right-6 w-14 h-14 rounded-full border-2 border-[#2E1B33] bg-[#FFB020] hover:bg-[#FF2E7E] hover:text-white text-[#2E1B33] shadow-hard z-30 transition-all duration-300 animate-bounce-in"
          onClick={scrollToTop}
        >
          <ArrowUp className="w-6 h-6" />
        </Button>
      )}
    </div>
  )
}
