"use client";

import React, { useState } from "react";
import { AlertTriangle, Save } from "lucide-react";
import type { SiteSettings } from "@/types/database";
import { ImageUploader } from "@/components/ui/ImageUploader";
import { useToast } from "@/components/providers/ToastProvider";

export function AdminSettingsClient({
  initialSettings,
}: {
  initialSettings: SiteSettings;
}) {
  const { toast } = useToast();
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [saving, setSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target: "site_settings", settings }),
      });
      if (!res.ok) throw new Error("Failed");
      toast({ type: "success", title: "System settings saved" });
    } catch {
      toast({ type: "error", title: "Failed to save settings" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-blaze-400">
            GLOBAL CONFIGURATION
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            System Settings
          </h1>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 px-5 py-2.5 text-xs font-semibold text-white shadow-blaze-sm"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card rounded-2xl p-6 border border-white/10 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">
            Brand, Locale & Currency
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-zinc-400">Brand Name</label>
              <input
                value={settings.brand_name}
                onChange={(e) =>
                  setSettings({ ...settings, brand_name: e.target.value })
                }
                className="w-full mt-1 rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400">Company Legal Name</label>
              <input
                value={settings.company_name}
                onChange={(e) =>
                  setSettings({ ...settings, company_name: e.target.value })
                }
                className="w-full mt-1 rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400">Timezone</label>
              <input
                value={settings.timezone}
                onChange={(e) =>
                  setSettings({ ...settings, timezone: e.target.value })
                }
                className="w-full mt-1 rounded-xl bg-black/60 border border-white/10 px-3 py-2 font-mono text-xs text-white"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400">Currency</label>
              <input
                value={settings.currency}
                onChange={(e) =>
                  setSettings({ ...settings, currency: e.target.value })
                }
                className="w-full mt-1 rounded-xl bg-black/60 border border-white/10 px-3 py-2 font-mono text-xs text-white"
              />
            </div>
          </div>

          <ImageUploader
            value={settings.logo_url}
            onChange={(logo_url) => setSettings({ ...settings, logo_url })}
            folder="brand"
            label="Custom Brand Logo URL"
          />
          <ImageUploader
            value={settings.favicon_url}
            onChange={(favicon_url) =>
              setSettings({ ...settings, favicon_url })
            }
            folder="brand"
            label="Custom Favicon URL"
          />
        </div>

        <div className="glass-card rounded-2xl p-6 border border-white/10 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">
            Email Templates & Alerts
          </h2>
          <div>
            <label className="text-xs text-zinc-400">Welcome Email Copy</label>
            <textarea
              rows={2}
              value={settings.email_templates.welcome}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  email_templates: {
                    ...settings.email_templates,
                    welcome: e.target.value,
                  },
                })
              }
              className="w-full mt-1 rounded-xl bg-black/60 border border-white/10 p-2.5 text-xs text-white"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400">Upgrade Confirmation Copy</label>
            <textarea
              rows={2}
              value={settings.email_templates.upgrade}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  email_templates: {
                    ...settings.email_templates,
                    upgrade: e.target.value,
                  },
                })
              }
              className="w-full mt-1 rounded-xl bg-black/60 border border-white/10 p-2.5 text-xs text-white"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400">Expiry Reminder Copy</label>
            <textarea
              rows={2}
              value={settings.email_templates.expiry_reminder}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  email_templates: {
                    ...settings.email_templates,
                    expiry_reminder: e.target.value,
                  },
                })
              }
              className="w-full mt-1 rounded-xl bg-black/60 border border-white/10 p-2.5 text-xs text-white"
            />
          </div>

          <div className="space-y-2 text-xs text-zinc-300 pt-2">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={settings.notification_prefs.alert_missing_free_signal}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    notification_prefs: {
                      ...settings.notification_prefs,
                      alert_missing_free_signal: e.target.checked,
                    },
                  })
                }
                className="accent-blaze-600"
              />
              Alert when daily free signal is missing
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={settings.notification_prefs.alert_expiring_7d}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    notification_prefs: {
                      ...settings.notification_prefs,
                      alert_expiring_7d: e.target.checked,
                    },
                  })
                }
                className="accent-blaze-600"
              />
              Send 7-day & 1-day expiry reminders automatically
            </label>
          </div>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="glass-card-red rounded-2xl p-6 border border-blaze-500/45 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-blaze-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-display text-base font-bold text-white">
              Danger Zone: Emergency Maintenance Lock
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Immediately puts the public landing page into maintenance mode
              while keeping Admin Panel accessible.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            setSettings({
              ...settings,
              maintenance_mode: !settings.maintenance_mode,
            })
          }
          className={`rounded-xl px-4 py-2 text-xs font-bold shrink-0 ${
            settings.maintenance_mode
              ? "bg-emerald-600 text-white"
              : "bg-blaze-600 text-white"
          }`}
        >
          {settings.maintenance_mode
            ? "Disable Maintenance Mode"
            : "Enable Maintenance Mode"}
        </button>
      </div>
    </form>
  );
}
