"use client";

import React, { useState } from "react";
import { Eye, Globe, Save, UploadCloud } from "lucide-react";
import type { LandingContent, SiteSettings } from "@/types/database";
import { ImageUploader } from "@/components/ui/ImageUploader";
import { useToast } from "@/components/providers/ToastProvider";

export function AdminContentClient({
  initialContent,
  initialSettings,
}: {
  initialContent: LandingContent;
  initialSettings: SiteSettings;
}) {
  const { toast } = useToast();
  const [content, setContent] = useState<LandingContent>(initialContent);
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [mediaUrl, setMediaUrl] = useState("");
  const [saving, setSaving] = useState(false);

  const saveCms = async (publish: boolean) => {
    setSaving(true);
    try {
      const [res1, res2] = await Promise.all([
        fetch("/api/admin/content", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            target: "content_blocks",
            publish,
            content,
          }),
        }),
        fetch("/api/admin/content", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            target: "site_settings",
            settings: {
              maintenance_mode: settings.maintenance_mode,
              maintenance_message: settings.maintenance_message,
              site_banner_enabled: settings.site_banner_enabled,
              site_banner_text: settings.site_banner_text,
              site_banner_link: settings.site_banner_link,
              seo_title: settings.seo_title,
              seo_description: settings.seo_description,
              og_image_url: settings.og_image_url,
              whatsapp_primary: settings.whatsapp_primary,
              whatsapp_secondary: settings.whatsapp_secondary,
              contact_phones: settings.contact_phones,
              socials: settings.socials,
            },
          }),
        }),
      ]);

      if (!res1.ok || !res2.ok) throw new Error("Failed to save CMS");
      toast({
        type: "success",
        title: publish ? "Published live to public site!" : "Draft saved",
      });
    } catch (err) {
      toast({
        type: "error",
        title: "Save failed",
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-blaze-400">
            NO-CODE LANDING CMS
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            Site Content Editor
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/?preview=draft"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-4 py-2 text-xs font-semibold text-white"
          >
            <Eye className="h-3.5 w-3.5" />
            Live Draft Preview
          </a>
          <button
            disabled={saving}
            onClick={() => saveCms(false)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 px-4 py-2 text-xs font-semibold text-white"
          >
            <Save className="h-3.5 w-3.5" />
            Save Draft
          </button>
          <button
            disabled={saving}
            onClick={() => saveCms(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 px-4 py-2 text-xs font-semibold text-white shadow-blaze-sm"
          >
            <UploadCloud className="h-3.5 w-3.5" />
            Publish Live
          </button>
        </div>
      </div>

      {/* Maintenance & Banner */}
      <div className="glass-card rounded-2xl p-6 border border-white/10 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm font-semibold text-white">
            <input
              type="checkbox"
              checked={settings.maintenance_mode}
              onChange={(e) =>
                setSettings({ ...settings, maintenance_mode: e.target.checked })
              }
              className="accent-blaze-600"
            />
            Maintenance Mode (Public Site Locked)
          </label>
          <textarea
            rows={2}
            value={settings.maintenance_message}
            onChange={(e) =>
              setSettings({ ...settings, maintenance_message: e.target.value })
            }
            className="w-full rounded-xl bg-black/60 border border-white/10 p-3 text-xs text-white"
          />
        </div>

        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm font-semibold text-white">
            <input
              type="checkbox"
              checked={settings.site_banner_enabled}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  site_banner_enabled: e.target.checked,
                })
              }
              className="accent-blaze-600"
            />
            Site-Wide Top Announcement Banner
          </label>
          <input
            placeholder="Banner Text"
            value={settings.site_banner_text}
            onChange={(e) =>
              setSettings({ ...settings, site_banner_text: e.target.value })
            }
            className="w-full rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-xs text-white"
          />
          <input
            placeholder="Banner Link (/register or #pricing)"
            value={settings.site_banner_link}
            onChange={(e) =>
              setSettings({ ...settings, site_banner_link: e.target.value })
            }
            className="w-full rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-xs text-white"
          />
        </div>
      </div>

      {/* Hero & Stats */}
      <div className="glass-card rounded-2xl p-6 border border-white/10 space-y-4">
        <h2 className="font-display text-lg font-bold text-white">
          Hero & Stats Strip
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            value={content.hero.badge}
            onChange={(e) =>
              setContent({
                ...content,
                hero: { ...content.hero, badge: e.target.value },
              })
            }
            placeholder="Hero Badge"
            className="rounded-xl bg-black/60 border border-white/10 px-3.5 py-2 text-xs text-white"
          />
          <input
            value={content.hero.headline}
            onChange={(e) =>
              setContent({
                ...content,
                hero: { ...content.hero, headline: e.target.value },
              })
            }
            placeholder="Hero Headline"
            className="rounded-xl bg-black/60 border border-white/10 px-3.5 py-2 text-xs text-white"
          />
        </div>
        <textarea
          rows={2}
          value={content.hero.subheadline}
          onChange={(e) =>
            setContent({
              ...content,
              hero: { ...content.hero, subheadline: e.target.value },
            })
          }
          className="w-full rounded-xl bg-black/60 border border-white/10 p-3 text-xs text-white"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {content.stats.map((st, idx) => (
            <div
              key={idx}
              className="rounded-xl bg-black/50 border border-white/10 p-3 space-y-2"
            >
              <input
                value={st.value}
                onChange={(e) => {
                  const next = [...content.stats];
                  next[idx] = { ...next[idx], value: e.target.value };
                  setContent({ ...content, stats: next });
                }}
                className="w-full rounded bg-black border border-white/10 px-2 py-1 font-mono text-sm font-bold text-blaze-400"
              />
              <input
                value={st.label}
                onChange={(e) => {
                  const next = [...content.stats];
                  next[idx] = { ...next[idx], label: e.target.value };
                  setContent({ ...content, stats: next });
                }}
                className="w-full rounded bg-black border border-white/10 px-2 py-1 text-xs text-white"
              />
            </div>
          ))}
        </div>
      </div>

      {/* SEO + Contact + Media Library */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card rounded-2xl p-6 border border-white/10 space-y-3">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-blaze-400" />
            <h2 className="font-display text-lg font-bold text-white">
              SEO, Contact & Socials
            </h2>
          </div>
          <input
            value={settings.seo_title}
            onChange={(e) =>
              setSettings({ ...settings, seo_title: e.target.value })
            }
            placeholder="SEO Title"
            className="w-full rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-xs text-white"
          />
          <textarea
            rows={2}
            value={settings.seo_description}
            onChange={(e) =>
              setSettings({ ...settings, seo_description: e.target.value })
            }
            placeholder="SEO Meta Description"
            className="w-full rounded-xl bg-black/60 border border-white/10 p-3 text-xs text-white"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              value={settings.whatsapp_primary}
              onChange={(e) =>
                setSettings({ ...settings, whatsapp_primary: e.target.value })
              }
              placeholder="Primary WhatsApp (9477...)"
              className="rounded-xl bg-black/60 border border-white/10 px-3 py-2 font-mono text-xs text-white"
            />
            <input
              value={settings.whatsapp_secondary}
              onChange={(e) =>
                setSettings({ ...settings, whatsapp_secondary: e.target.value })
              }
              placeholder="Secondary WhatsApp (9478...)"
              className="rounded-xl bg-black/60 border border-white/10 px-3 py-2 font-mono text-xs text-white"
            />
          </div>
          <ImageUploader
            value={settings.og_image_url}
            onChange={(og_image_url) =>
              setSettings({ ...settings, og_image_url })
            }
            folder="seo"
            label="OG Share Image"
          />
        </div>

        <div className="glass-card rounded-2xl p-6 border border-white/10 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">
            Media Library & FAQ Editor
          </h2>
          <ImageUploader
            value={mediaUrl}
            onChange={setMediaUrl}
            folder="media-library"
            label="Upload Asset to Firebase Storage"
          />
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {content.faqs.map((faq, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-black/50 border border-white/10 p-3 space-y-1.5"
              >
                <input
                  value={faq.question}
                  onChange={(e) => {
                    const next = [...content.faqs];
                    next[idx] = { ...next[idx], question: e.target.value };
                    setContent({ ...content, faqs: next });
                  }}
                  className="w-full rounded bg-black border border-white/10 px-2.5 py-1 text-xs font-semibold text-white"
                />
                <textarea
                  rows={2}
                  value={faq.answer}
                  onChange={(e) => {
                    const next = [...content.faqs];
                    next[idx] = { ...next[idx], answer: e.target.value };
                    setContent({ ...content, faqs: next });
                  }}
                  className="w-full rounded bg-black border border-white/10 p-2 text-xs text-zinc-300"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
