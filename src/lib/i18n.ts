export type Language = "en" | "si";

export const DICTIONARY: Record<
  Language,
  {
    navFeatures: string;
    navCompare: string;
    navPricing: string;
    navFreeSignal: string;
    navFaq: string;
    navLogin: string;
    navDashboard: string;
    ctaStartFree: string;
    ctaGoPremium: string;
    ctaBuyNow: string;
    heroTag: string;
    freeSignalHeading: string;
    lockedGuestTitle: string;
    lockedGuestDesc: string;
    disclaimer: string;
  }
> = {
  en: {
    navFeatures: "Modules",
    navCompare: "Compare",
    navPricing: "Pricing",
    navFreeSignal: "Free Signal",
    navFaq: "FAQ",
    navLogin: "Terminal Login",
    navDashboard: "Open Terminal",
    ctaStartFree: "Start Free",
    ctaGoPremium: "Go Premium",
    ctaBuyNow: "Buy via WhatsApp",
    heroTag: "BINANCE FUTURES QUANTUM ENGINE",
    freeSignalHeading: "Today's Daily Free Signal",
    lockedGuestTitle: "Signal Telemetry Encrypted",
    lockedGuestDesc:
      "Sign in or register a free account to reveal today's Entry, TP1–TP3, Stop Loss, and Conviction Score.",
    disclaimer: "Trading involves risk. Not financial advice.",
  },
  si: {
    navFeatures: "විශේෂාංග",
    navCompare: "සංසන්දනය",
    navPricing: "මිල ගණන්",
    navFreeSignal: "නොමිලේ සිග්නල්",
    navFaq: "ප්‍රශ්න",
    navLogin: "පිවිසෙන්න",
    navDashboard: "පුවරුව වෙත",
    ctaStartFree: "නොමිලේ අරඹන්න",
    ctaGoPremium: "Premium ගන්න",
    ctaBuyNow: "WhatsApp මගින් මිලදී ගන්න",
    heroTag: "BINANCE FUTURES ක්වොන්ටම් පද්ධතිය",
    freeSignalHeading: "අද දින නොමිලේ සිග්නල් එක",
    lockedGuestTitle: "සිග්නල් දත්ත ආරක්ෂිතයි",
    lockedGuestDesc:
      "අද දින Entry, TP1–TP3, Stop Loss සහ Conviction Score බැලීමට නොමිලේ ගිණුමක් සාදා පිවිසෙන්න.",
    disclaimer: "වෙළඳාම අවදානම් සහිතයි. මෙය මූල්‍ය උපදෙසක් නොවේ.",
  },
};
