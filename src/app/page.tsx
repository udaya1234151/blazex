import React from "react";
import type { Metadata } from "next";
import {
  getActivePackages,
  getLandingContent,
  getPublicSignalTicker,
  getSiteSettings,
  getTodayFreeSignalsForUser,
} from "@/lib/data";
import { getServerAuthContext } from "@/lib/auth";
import { LandingClient } from "@/components/landing/LandingClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: settings.seo_title,
    description: settings.seo_description,
    openGraph: settings.og_image_url
      ? { images: [{ url: settings.og_image_url }] }
      : undefined,
  };
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string }>;
}) {
  const params = await searchParams;
  const auth = await getServerAuthContext();
  const useDraft = Boolean(auth?.isAdmin && params?.preview === "draft");

  const [settings, content, packages, todayFreeSignals, tickerItems] =
    await Promise.all([
      getSiteSettings(),
      getLandingContent(useDraft),
      getActivePackages(),
      getTodayFreeSignalsForUser(2),
      getPublicSignalTicker(),
    ]);

  return (
    <LandingClient
      content={content}
      packages={packages}
      settings={settings}
      todayFreeSignals={todayFreeSignals}
      tickerItems={tickerItems}
      userEmail={auth?.email}
      userName={auth?.profile.full_name}
      isLoggedIn={Boolean(auth)}
      isAdmin={Boolean(auth?.isAdmin)}
    />
  );
}
