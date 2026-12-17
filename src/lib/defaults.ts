import type { LandingContent, PackagePlan, SiteSettings } from "@/types/database";

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: "default",
  brand_name: "BlazeX Signals",
  company_name: "BlazeX Software Solutions",
  logo_url: "",
  favicon_url: "",
  maintenance_mode: false,
  maintenance_message:
    "BlazeX terminal is undergoing scheduled calibration. We will be back online shortly.",
  site_banner_enabled: false,
  site_banner_text: "",
  site_banner_link: "",
  whatsapp_primary: "94774337016",
  whatsapp_secondary: "94781381040",
  contact_phones: ["0774337016", "0781381040"],
  socials: {
    telegram: "https://t.me/blazexsignals",
    twitter: "https://x.com/blazexsignals",
    instagram: "https://instagram.com/blazexsignals",
    youtube: "https://youtube.com/@blazexsignals",
  },
  seo_title: "BlazeX Signals — Trade Smarter. Strike First.",
  seo_description:
    "Aggressive Binance Futures crypto signal and 14-module Quantum Scanner Android app built by BlazeX Software Solutions.",
  og_image_url: "",
  email_templates: {
    welcome: "Welcome to BlazeX Signals. Your free daily signal terminal is now active.",
    upgrade:
      "Your BlazeX Premium access is unlocked! Download the Android APK directly inside your dashboard.",
    expiry_reminder:
      "Your BlazeX Premium subscription expires soon. Renew via WhatsApp to keep Quantum Scanner & Safe A+ alerts.",
  },
  notification_prefs: {
    alert_missing_free_signal: true,
    alert_expiring_7d: true,
    alert_failed_logins: true,
    email_on_upgrade: true,
  },
  timezone: "Asia/Colombo",
  currency: "LKR",
  updated_at: new Date().toISOString(),
};

export const DEFAULT_PACKAGES: PackagePlan[] = [
  {
    id: "pkg-1-month",
    slug: "1-month",
    name: "1 Month Pro",
    price_lkr: 4900,
    duration_days: 30,
    is_lifetime: false,
    badge: "Starter Pro",
    description: "Full Binance Futures signal feed, Safe A+ alerts & Android APK access for 30 days.",
    features: [
      "Unlimited real-time Futures signals",
      "Safe A+ 20/20 conviction alerts",
      "BlazeX Android APK (Quantum Scanner)",
      "Money Manager & Risk Calculator",
      "1H background market scan worker",
      "Priority WhatsApp support",
    ],
    active: true,
    is_highlighted: false,
    sort_order: 1,
    discount_price_lkr: null,
    offer_label: "",
    offer_ends_at: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "pkg-3-months",
    slug: "3-months",
    name: "3 Months Elite",
    price_lkr: 10000,
    duration_days: 90,
    is_lifetime: false,
    badge: "Best Value",
    description: "Save 32% with quarterly access to the full Quantum Scanner suite and analytics.",
    features: [
      "Everything in 1 Month Pro",
      "32% quarterly savings vs monthly",
      "Order Book & Trader Sentiment pulse",
      "Chart Overlays (EMA, Bollinger, Fib)",
      "Live Position Tracker & PnL analytics",
      "Direct admin inbox & early beta builds",
    ],
    active: true,
    is_highlighted: false,
    sort_order: 2,
    discount_price_lkr: null,
    offer_label: "",
    offer_ends_at: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "pkg-lifetime",
    slug: "lifetime",
    name: "Lifetime VIP",
    price_lkr: 25000,
    duration_days: null,
    is_lifetime: true,
    badge: "VIP",
    description: "Permanent lifetime license to BlazeX Signals web terminal and all future Android APK releases.",
    features: [
      "Lifetime access — zero recurring fees",
      "All future Android APK & v3+ upgrades",
      "VIP Safe A+ priority push alerts",
      "Full 14-module Quantum Scanner engine",
      "1-on-1 onboarding & risk setup call",
      "VIP badge & lifetime priority desk",
    ],
    active: true,
    is_highlighted: true,
    sort_order: 3,
    discount_price_lkr: null,
    offer_label: "",
    offer_ends_at: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export const DEFAULT_LANDING_CONTENT: LandingContent = {
  hero: {
    badge: "BINANCE FUTURES QUANTUM ENGINE v2.4",
    headline: "Trade Smarter. Strike First.",
    subheadline:
      "Institutional-grade 14-module confluence scanner, 0–20 conviction scoring, and Safe A+ futures execution delivered straight to your Android terminal.",
    cta_primary: "Start Free",
    cta_secondary: "Go Premium",
  },
  stats: [
    {
      label: "Safe A+ Track Record",
      value: "20/20",
      suffix: "",
      detail: "Verified high-conviction setups",
    },
    {
      label: "Confluence Modules",
      value: "14",
      suffix: "",
      detail: "Multi-timeframe market validation",
    },
    {
      label: "Conviction Scoring",
      value: "0-20",
      suffix: "",
      detail: "Quantified risk-adjusted edge",
    },
    {
      label: "Background Scanner",
      value: "1H",
      suffix: "Cycle",
      detail: "Autonomous hourly Binance sweeps",
    },
  ],
  features: [
    {
      id: "pulse",
      title: "Futures Market Pulse",
      description:
        "Real-time funding rates, open interest surges, and liquidity sweeps across top Binance USDT-M perpetual pairs.",
      tag: "LIVE TELEMETRY",
      span: "wide",
    },
    {
      id: "quantum",
      title: "Quantum Scanner",
      description:
        "14 independent technical and order-flow confluence checks scored from 0 to 20 before any alert fires.",
      tag: "14 MODULES",
      span: "normal",
    },
    {
      id: "safe-a-plus",
      title: "Safe A+ Alerts",
      description:
        "Ultra-selective setups requiring near-perfect trend, structure, and momentum alignment (20/20 verified record).",
      tag: "HIGHEST EDGE",
      span: "normal",
    },
    {
      id: "order-book",
      title: "Order Book & Trader Sentiment",
      description:
        "Track whale bid/ask walls, long/short retail skew, and liquidation clusters before price reacts.",
      tag: "DEPTH MATRIX",
      span: "normal",
    },
    {
      id: "money-manager",
      title: "Money Manager",
      description:
        "Precision position sizing, leverage caps, and isolated margin risk calculator built to protect capital.",
      tag: "RISK ENGINE",
      span: "normal",
    },
    {
      id: "position-tracker",
      title: "Live Position Tracker",
      description:
        "Monitor TP1, TP2, TP3 milestones, trailing stop shifts, and realized R:R performance in real time.",
      tag: "EXECUTION",
      span: "wide",
    },
    {
      id: "worker",
      title: "1-Hour Background Scan Worker",
      description:
        "Autonomous Android background engine scans Binance Futures every hour without draining your battery.",
      tag: "AUTONOMOUS",
      span: "wide",
    },
    {
      id: "overlays",
      title: "Chart Overlays (EMA, Bollinger, Fib)",
      description:
        "Instant visual confluence with dynamic EMA ribbons, Bollinger squeezes, and auto Fibonacci retracements.",
      tag: "VISUALS",
      span: "wide",
    },
  ],
  how_it_works: [
    {
      step: "01",
      title: "Register Your Terminal",
      description:
        "Create your free BlazeX account in under 30 seconds. Email verification activates your personal dashboard.",
    },
    {
      step: "02",
      title: "Receive Today's Free Signal",
      description:
        "Unlock one curated Binance Futures signal every single day with exact Entry, TP1–TP3, SL, and conviction score.",
    },
    {
      step: "03",
      title: "Upgrade for Full Precision",
      description:
        "Select 1 Month, 3 Months, or Lifetime VIP via WhatsApp to unlock all Safe A+ signals and the Android APK.",
    },
  ],
  testimonials: [
    {
      name: "Kavinda Perera",
      role: "Lifetime VIP Member · Colombo",
      quote:
        "The 0–20 conviction score completely eliminated my overtrading. I only take Safe A+ setups now and my drawdown dropped sharply.",
      pnl: "+142.8%",
      pair: "SOLUSDT · 10x",
    },
    {
      name: "Dilshan Jayawardena",
      role: "3 Months Elite · Kandy",
      quote:
        "Having the Money Manager right beside every signal forces discipline. TP1 hits consistently before I move stop to breakeven.",
      pnl: "+86.4%",
      pair: "BTCUSDT · 15x",
    },
    {
      name: "Nadeesha Silva",
      role: "Lifetime VIP Member · Galle",
      quote:
        "The Android APK background worker alerts me right on my phone while I work. Worth every rupee of the Lifetime tier.",
      pnl: "+119.2%",
      pair: "ETHUSDT · 10x",
    },
  ],
  results_gallery: [
    {
      title: "BTCUSDT Short Liquidity Sweep",
      pair: "BTCUSDT",
      pnl: "+94.5% ROE",
      image_url: "",
    },
    {
      title: "SOLUSDT Safe A+ 20/20 Breakout",
      pair: "SOLUSDT",
      pnl: "+168.0% ROE",
      image_url: "",
    },
    {
      title: "ETHUSDT Fib 0.618 Reversal",
      pair: "ETHUSDT",
      pnl: "+78.2% ROE",
      image_url: "",
    },
  ],
  faqs: [
    {
      question: "How does the Free plan differ from Premium?",
      answer:
        "Free members receive 2 verified signals per day on the web dashboard with a 7-day archive. Premium members unlock the full real-time signal feed, Safe A+ priority alerts, Money Manager tools, analytics, and the BlazeX Android APK.",
    },
    {
      question: "How do I activate Premium after clicking Buy Now?",
      answer:
        "Clicking Buy Now logs a pending request in our system and opens WhatsApp (0774337016) with your plan and email prefilled. Once your bank transfer or payment slip is verified, our team upgrades your account within minutes and sends your Android APK download link.",
    },
    {
      question: "What does the 0–20 Conviction Score mean?",
      answer:
        "Every setup is evaluated across 14 confluence modules including EMA structure, Bollinger volatility, Fibonacci levels, funding, and order-book skew. Scores 18–20 qualify for Safe A+ status.",
    },
    {
      question: "Is BlazeX Signals available on Android?",
      answer:
        "Yes! Premium and Lifetime members gain exclusive access to the BlazeX Signals Android APK release hub with full version history, 1-hour background scan worker, and instant alert notifications.",
    },
    {
      question: "Are signals financial advice or guaranteed profits?",
      answer:
        "No. Cryptocurrency futures trading carries substantial risk of loss. BlazeX Signals provides analytical market setups and risk tools for educational and informational purposes only.",
    },
  ],
  footer: {
    tagline:
      "Precision Binance Futures intelligence and mobile scanner infrastructure engineered by BlazeX Software Solutions.",
    risk_disclaimer:
      "Trading involves risk. Cryptocurrency futures leverage can amplify both gains and losses. Nothing on BlazeX Signals constitutes financial advice.",
    copyright: `© ${new Date().getFullYear()} BlazeX Software Solutions. All rights reserved.`,
  },
};
