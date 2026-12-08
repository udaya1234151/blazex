"use client";

import React from "react";
import { ShieldAlert } from "lucide-react";
import type {
  LandingContent,
  PackagePlan,
  Signal,
  SiteSettings,
} from "@/types/database";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { Preloader } from "@/components/ui/Preloader";
import { SpotlightGrid } from "@/components/ui/SpotlightGrid";
import { CookieNotice } from "@/components/ui/CookieNotice";
import { BlazeLogo } from "@/components/ui/BlazeLogo";
import { Navbar } from "@/components/landing/Navbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { StatsStrip } from "@/components/landing/StatsStrip";
import { BentoFeatures } from "@/components/landing/BentoFeatures";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { ComparisonTable } from "@/components/landing/ComparisonTable";
import { PricingSection } from "@/components/landing/PricingSection";
import { FreeSignalTeaser } from "@/components/landing/FreeSignalTeaser";
import { TestimonialsFaqFooter } from "@/components/landing/TestimonialsFaqFooter";

import type { PublicTickerItem } from "@/lib/data";

export function LandingClient({
  content,
  packages,
  settings,
  todayFreeSignal,
  tickerItems,
  userEmail,
  userName,
  isLoggedIn,
  isAdmin,
}: {
  content: LandingContent;
  packages: PackagePlan[];
  settings: SiteSettings;
  todayFreeSignal: Signal | null;
  tickerItems: PublicTickerItem[];
  userEmail?: string;
  userName?: string;
  isLoggedIn: boolean;
  isAdmin: boolean;
}) {
  if (settings.maintenance_mode && !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#050505]">
        <SpotlightGrid />
        <div className="relative z-10 max-w-md w-full glass-card-red rounded-2xl p-8 text-center border border-blaze-500/40">
          <div className="flex justify-center mb-5">
            <BlazeLogo />
          </div>
          <div className="mx-auto h-12 w-12 rounded-xl bg-blaze-600/20 border border-blaze-500/40 flex items-center justify-center text-blaze-400 mb-4">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">
            Terminal Maintenance
          </h1>
          <p className="mt-3 text-sm text-zinc-300 leading-relaxed">
            {settings.maintenance_message}
          </p>
        </div>
      </div>
    );
  }

  return (
    <SmoothScrollProvider>
      <Preloader />
      <SpotlightGrid />
      <div className="relative z-10 min-h-screen flex flex-col">
        <Navbar settings={settings} isLoggedIn={isLoggedIn} isAdmin={isAdmin} />
        <main className="flex-1">
          <HeroSection hero={content.hero} tickerItems={tickerItems} />
          <StatsStrip stats={content.stats} />
          <BentoFeatures features={content.features} />
          <HowItWorks steps={content.how_it_works} />
          <ComparisonTable />
          <PricingSection
            packages={packages}
            settings={settings}
            userEmail={userEmail}
            userName={userName}
          />
          <FreeSignalTeaser
            todayFreeSignal={todayFreeSignal}
            isLoggedIn={isLoggedIn}
          />
          <TestimonialsFaqFooter content={content} settings={settings} />
        </main>
        <CookieNotice />
      </div>
    </SmoothScrollProvider>
  );
}
