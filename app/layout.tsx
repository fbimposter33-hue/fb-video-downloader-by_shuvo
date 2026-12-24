import type React from "react"
import type { Metadata, Viewport } from "next"
import { Baloo_Da_2, Hind_Siliguri, JetBrains_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { Suspense } from "react"
import "./globals.css"
import { AnimReveal } from "@/components/anim-reveal"

const baloo = Baloo_Da_2({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-baloo",
})

const hind = Hind_Siliguri({
  subsets: ["latin", "bengali"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-hind",
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jetbrains-mono",
})

export const viewport: Viewport = {
  themeColor: "#FF2E7E",
}

export const metadata: Metadata = {
  title: "SHUVO Facebook Downloader - Download FB Videos in High Quality",
  description:
    "Download Facebook videos, reels, and posts in high quality for free. Fast, secure, and easy-to-use Facebook video downloader with no registration required.",
  keywords:
    "facebook video downloader, download facebook videos, fb video downloader, facebook reels downloader, facebook video download, social media downloader",
  authors: [{ name: "Shuvo Ahmed" }],
  creator: "Shuvo Ahmed",
  publisher: "SHUVO Facebook Downloader",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL("https://fb.satools.xyz"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "SHUVO Facebook Downloader - Download FB Videos in High Quality",
    description:
      "Download Facebook videos, reels, and posts in high quality for free. Fast, secure, and easy-to-use Facebook video downloader.",
    url: "https://fb.satools.xyz",
    siteName: "SHUVO Facebook Downloader",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "SHUVO Facebook Downloader - Download FB Videos in High Quality",
    description:
      "Download Facebook videos, reels, and posts in high quality for free. Fast, secure, and easy-to-use Facebook video downloader.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  category: "technology",
  generator: "Next.js",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <head>
        {/* Google tag (gtag.js) */}
        <script
          async
          src="https://www.googletagmanager.com/gtag/js?id=G-P9885KRDJN"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'G-P9885KRDJN');`,
          }}
        />
      </head>
      <body className={`font-sans ${baloo.variable} ${hind.variable} ${jetbrainsMono.variable} antialiased`}>
        <div className="sa-intro" aria-hidden="true"><i /><i /><i /></div>
        <Suspense fallback={null}>{children}</Suspense>
        <AnimReveal />
        <Analytics />
      </body>
    </html>
  )
}
