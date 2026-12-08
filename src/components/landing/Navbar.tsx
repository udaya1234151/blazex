"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, X, Globe, Terminal, ArrowRight } from "lucide-react";
import { BlazeLogo } from "@/components/ui/BlazeLogo";
import { useLanguage } from "@/components/providers/LanguageProvider";
import type { SiteSettings } from "@/types/database";

export function Navbar({
  settings,
  isLoggedIn,
  isAdmin,
}: {
  settings: SiteSettings;
  isLoggedIn: boolean;
  isAdmin: boolean;
}) {
  const { lang, setLang, t } = useLanguage();
  const [open, setOpen] = useState(false);

  const navLinks = [
    { href: "#features", label: t.navFeatures },
    { href: "#compare", label: t.navCompare },
    { href: "#pricing", label: t.navPricing },
    { href: "#free-signal", label: t.navFreeSignal },
    { href: "#faq", label: t.navFaq },
  ];

  return (
    <header className="sticky top-0 z-40">
      {settings.site_banner_enabled && settings.site_banner_text && (
        <div className="bg-gradient-to-r from-blaze-700 via-blaze-600 to-blaze-700 text-white text-xs font-medium py-2 px-4 text-center">
          {settings.site_banner_link ? (
            <Link href={settings.site_banner_link} className="hover:underline">
              {settings.site_banner_text} →
            </Link>
          ) : (
            <span>{settings.site_banner_text}</span>
          )}
        </div>
      )}

      <div className="border-b border-white/[0.07] bg-[#050505]/80 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0">
            <BlazeLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm text-zinc-400 hover:text-white transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "si" : "en")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 px-3 py-2 text-xs font-mono text-zinc-300 transition"
              title="Switch Language (English / Sinhala)"
            >
              <Globe className="h-3.5 w-3.5 text-blaze-400" />
              {lang === "en" ? "EN" : "සිං"}
            </button>

            {isLoggedIn ? (
              <>
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/15 px-3.5 py-2 text-xs font-semibold text-white transition"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 px-4 py-2 text-xs font-semibold text-white shadow-blaze-sm hover:shadow-blaze-md transition"
                >
                  <Terminal className="h-3.5 w-3.5" />
                  {t.navDashboard}
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-xl px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:text-white transition"
                >
                  {t.navLogin}
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 px-4 py-2 text-xs font-semibold text-white shadow-blaze-sm hover:shadow-blaze-md transition"
                >
                  {t.ctaStartFree}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="md:hidden rounded-xl p-2 text-zinc-300 hover:bg-white/10"
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {open && (
          <div className="md:hidden border-t border-white/10 bg-[#070709] px-4 py-4 space-y-3">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="block py-1.5 text-sm text-zinc-300 hover:text-white"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setLang(lang === "en" ? "si" : "en")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs font-mono text-zinc-300"
              >
                <Globe className="h-3.5 w-3.5 text-blaze-400" />
                {lang === "en" ? "English" : "සිංහල"}
              </button>
              <div className="flex flex-wrap items-center gap-2">
                {!isLoggedIn && (
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className="rounded-xl bg-white/5 border border-white/10 px-3.5 py-2 text-xs font-semibold text-zinc-200"
                  >
                    {t.navLogin}
                  </Link>
                )}
                {isLoggedIn && isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setOpen(false)}
                    className="rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-xs font-semibold text-white"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  href={isLoggedIn ? "/dashboard" : "/register"}
                  onClick={() => setOpen(false)}
                  className="rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 px-4 py-2 text-xs font-semibold text-white"
                >
                  {isLoggedIn ? t.navDashboard : t.ctaStartFree}
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
