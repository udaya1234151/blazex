import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { ToastProvider } from "@/components/providers/ToastProvider";
import { LanguageProvider } from "@/components/providers/LanguageProvider";
import { FirebaseAnalyticsInit } from "@/components/providers/FirebaseAnalyticsInit";
import { ClientProtection } from "@/components/providers/ClientProtection";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://blazexsignals.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "BlazeX Signals — Trade Smarter. Strike First.",
    template: "%s | BlazeX Signals",
  },
  description:
    "Aggressive Binance Futures crypto signal terminal and 14-module Quantum Scanner Android app by BlazeX Software Solutions.",
  keywords: [
    "Binance Futures signals",
    "crypto scanner Android app",
    "BlazeX Signals",
    "BlazeX Software Solutions",
    "Safe A+ crypto signals",
  ],
  other: {
    "google-adsense-account": "ca-pub-8280900965751746",
  },
  openGraph: {
    title: "BlazeX Signals — Trade Smarter. Strike First.",
    description:
      "14-module confluence scanner, 0-20 conviction scoring, and Safe A+ Binance Futures execution.",
    type: "website",
    siteName: "BlazeX Signals",
  },
  twitter: {
    card: "summary_large_image",
    title: "BlazeX Signals — Trade Smarter. Strike First.",
    description:
      "Precision Binance Futures signals and Quantum Scanner Android terminal.",
  },
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#050505",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <Script
          id="adsbygoogle-init"
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8280900965751746"
          crossOrigin="anonymous"
          strategy="afterInteractive"
        />
      </head>
      <body className="min-h-screen bg-[#050505] text-white font-sans antialiased">
        <ClientProtection />
        <FirebaseAnalyticsInit />
        <LanguageProvider>
          <ToastProvider>{children}</ToastProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
