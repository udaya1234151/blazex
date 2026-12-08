"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  ChevronDown,
  MessageCircle,
  Phone,
  Send,
  TrendingUp,
} from "lucide-react";
import type { LandingContent, SiteSettings } from "@/types/database";
import { BlazeLogo } from "@/components/ui/BlazeLogo";
import { useToast } from "@/components/providers/ToastProvider";
import { useLanguage } from "@/components/providers/LanguageProvider";

export function TestimonialsFaqFooter({
  content,
  settings,
}: {
  content: LandingContent;
  settings: SiteSettings;
}) {
  const { toast } = useToast();
  const { t } = useLanguage();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "Membership & Scanner Inquiry",
    message: "",
  });
  const [sending, setSending] = useState(false);

  const submitSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, type: "contact" }),
      });
      if (!res.ok) throw new Error("Failed to send");
      toast({
        type: "success",
        title: "Inquiry received",
        description: "Our BlazeX desk will reply via email or WhatsApp shortly.",
      });
      setForm({
        name: "",
        email: "",
        phone: "",
        subject: "Membership & Scanner Inquiry",
        message: "",
      });
    } catch {
      toast({
        type: "error",
        title: "Submission error",
        description: "You can reach us directly on WhatsApp: 0774337016.",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {/* Testimonials & Verified Results */}
      <section className="py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="font-mono text-xs uppercase tracking-[0.25em] text-blaze-400">
              MEMBER RESULTS
            </span>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold text-white">
              Executed Inside the Terminal
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {content.testimonials.map((item, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.08 }}
                className="glass-card rounded-2xl p-6 border border-white/10 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold">
                      {item.pnl}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-400">
                      {item.pair}
                    </span>
                  </div>
                  <p className="mt-4 text-sm text-zinc-300 leading-relaxed">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-white/10">
                  <p className="text-sm font-semibold text-white">{item.name}</p>
                  <p className="text-xs text-zinc-500">{item.role}</p>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Results Gallery */}
          {content.results_gallery.length > 0 && (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
              {content.results_gallery.map((resItem, i) => (
                <div
                  key={i}
                  className="glass-card rounded-xl p-4 border border-white/[0.08] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                      <TrendingUp className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {resItem.title}
                      </p>
                      <p className="font-mono text-xs text-zinc-400">
                        {resItem.pair}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-emerald-400">
                    {resItem.pnl}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* FAQ + Contact Desk */}
      <section id="faq" className="py-20 border-t border-white/[0.06]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7">
            <span className="font-mono text-xs uppercase tracking-[0.25em] text-blaze-400">
              INTELLIGENCE BRIEFING
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold text-white mb-8">
              Frequently Asked Questions
            </h2>

            <div className="space-y-3">
              {content.faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={idx}
                    className="glass-card rounded-2xl border border-white/10 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-5 py-4 flex items-center justify-between text-left gap-4"
                    >
                      <span className="font-semibold text-sm sm:text-base text-white">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-blaze-400 shrink-0 transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    <AnimatePresence>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <p className="px-5 pb-5 text-sm text-zinc-400 leading-relaxed border-t border-white/[0.06] pt-3">
                            {faq.answer}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Direct Support Desk Form */}
          <div className="lg:col-span-5">
            <div className="glass-card-red rounded-2xl p-6 sm:p-7 border border-blaze-500/30">
              <h3 className="font-display text-xl font-bold text-white">
                Contact BlazeX Support Desk
              </h3>
              <p className="mt-1 text-xs text-zinc-400">
                Questions about APK installation, LKR bank transfers, or VIP onboarding?
              </p>

              <form onSubmit={submitSupport} className="mt-5 space-y-3">
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Full Name"
                  className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blaze-500"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="Email Address"
                    className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blaze-500"
                  />
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="WhatsApp / Phone"
                    className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blaze-500"
                  />
                </div>
                <textarea
                  required
                  rows={3}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="How can our trading desk help?"
                  className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blaze-500 resize-none"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 py-3 text-sm font-semibold text-white shadow-blaze-sm hover:shadow-blaze-md transition disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {sending ? "Sending..." : "Send to Support Inbox"}
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-300">
                <a
                  href={`https://wa.me/${settings.whatsapp_primary || "94774337016"}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-emerald-400 hover:underline font-mono"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp: {settings.contact_phones?.[0] || "0774337016"}
                </a>
                <span className="inline-flex items-center gap-1.5 font-mono text-zinc-400">
                  <Phone className="h-3.5 w-3.5 text-blaze-400" />
                  {settings.contact_phones?.[1] || "0781381040"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Risk Disclaimer Strip */}
      <section className="py-6 border-t border-blaze-500/20 bg-blaze-900/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-start sm:items-center gap-3 text-xs text-zinc-300">
          <AlertTriangle className="h-4 w-4 text-blaze-400 shrink-0 mt-0.5 sm:mt-0" />
          <p>
            <strong className="text-white">{t.disclaimer}</strong>{" "}
            {content.footer.risk_disclaimer}
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.08] bg-[#030304] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <BlazeLogo />
            <p className="mt-4 text-sm text-zinc-400 max-w-md leading-relaxed">
              {content.footer.tagline}
            </p>
            <div className="mt-4 flex flex-wrap gap-3 text-xs font-mono text-zinc-300">
              <a
                href={`https://wa.me/${settings.whatsapp_primary || "94774337016"}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5"
              >
                WhatsApp: 0774337016
              </a>
              <a
                href="tel:0781381040"
                className="rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5"
              >
                Hotline: 0781381040
              </a>
            </div>
          </div>

          <div>
            <h4 className="font-mono text-xs uppercase tracking-wider text-zinc-400 mb-3">
              Legal & Compliance
            </h4>
            <ul className="space-y-2 text-sm text-zinc-400">
              <li>
                <Link href="/terms" className="hover:text-white">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/risk-disclosure" className="hover:text-white">
                  Risk Disclosure
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-mono text-xs uppercase tracking-wider text-zinc-400 mb-3">
              Channels
            </h4>
            <ul className="space-y-2 text-sm text-zinc-400">
              {Object.entries(settings.socials || {}).map(([name, url]) => (
                <li key={name}>
                  <a
                    href={url || "#"}
                    target="_blank"
                    rel="noreferrer"
                    className="capitalize hover:text-white"
                  >
                    {name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-10 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <span>{content.footer.copyright}</span>
          <span className="font-mono">
            Engineered by {settings.company_name} · Timezone: Asia/Colombo
          </span>
        </div>
      </footer>
    </>
  );
}
