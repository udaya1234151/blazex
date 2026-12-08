"use client";

import React, { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Save, Tag, Trash2 } from "lucide-react";
import type { Coupon, PackagePlan } from "@/types/database";
import { formatLKR } from "@/lib/utils";
import { useToast } from "@/components/providers/ToastProvider";

export function AdminPackagesClient({
  initialPackages,
  initialCoupons,
}: {
  initialPackages: PackagePlan[];
  initialCoupons: Coupon[];
}) {
  const { toast } = useToast();
  const [packages, setPackages] = useState<PackagePlan[]>(initialPackages);
  const [coupons, setCoupons] = useState<Coupon[]>(initialCoupons);
  const [newCoupon, setNewCoupon] = useState({
    code: "",
    discountType: "percent" as "percent" | "fixed",
    discountValue: 15,
    maxUses: "",
    expiresAt: "",
  });

  const updateLocalPkg = (id: string, patch: Partial<PackagePlan>) => {
    setPackages((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
  };

  const moveFeature = (pkgId: string, idx: number, dir: -1 | 1) => {
    const pkg = packages.find((p) => p.id === pkgId);
    if (!pkg) return;
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= pkg.features.length) return;
    const copy = [...pkg.features];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    updateLocalPkg(pkgId, { features: copy });
  };

  const savePkg = async (pkg: PackagePlan) => {
    const res = await fetch("/api/admin/packages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "package",
        id: pkg.id,
        name: pkg.name,
        price_lkr: Number(pkg.price_lkr),
        duration_days: pkg.is_lifetime ? null : Number(pkg.duration_days || 30),
        is_lifetime: pkg.is_lifetime,
        badge: pkg.badge,
        description: pkg.description,
        features: pkg.features,
        active: pkg.active,
        is_highlighted: pkg.is_highlighted,
        discount_price_lkr: pkg.discount_price_lkr
          ? Number(pkg.discount_price_lkr)
          : null,
        offer_label: pkg.offer_label || "",
        offer_ends_at: pkg.offer_ends_at || null,
      }),
    });
    if (!res.ok) {
      toast({ type: "error", title: "Failed to save package" });
      return;
    }
    toast({ type: "success", title: `${pkg.name} updated live` });
  };

  const addPlan = async () => {
    const res = await fetch("/api/admin/packages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "6 Months Alpha",
        slug: `plan-${Date.now()}`,
        priceLkr: 16500,
        durationDays: 180,
        badge: "Popular",
        description: "Semi-annual full terminal access.",
        features: ["All Premium signals", "Android APK access"],
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setPackages((prev) => [...prev, json.pkg]);
      toast({ type: "success", title: "New package added" });
    }
  };

  const deletePkg = async (id: string) => {
    await fetch(`/api/admin/packages?id=${id}&kind=package`, {
      method: "DELETE",
    });
    setPackages((prev) => prev.filter((p) => p.id !== id));
    toast({ type: "info", title: "Package removed" });
  };

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/packages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "coupon", ...newCoupon }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ type: "error", title: json.error || "Coupon error" });
      return;
    }
    setCoupons((prev) => [json.coupon, ...prev]);
    setNewCoupon({
      code: "",
      discountType: "percent",
      discountValue: 15,
      maxUses: "",
      expiresAt: "",
    });
    toast({ type: "success", title: "Coupon created" });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-blaze-400">
            PRICING & PROMOTIONS
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            Packages, Offers & Coupons
          </h1>
        </div>
        <button
          onClick={addPlan}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 px-4 py-2.5 text-xs font-semibold text-white"
        >
          <Plus className="h-4 w-4" />
          Add New Plan
        </button>
      </div>

      {/* Packages Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {packages.map((pkg) => (
          <div
            key={pkg.id}
            className="glass-card rounded-2xl p-5 border border-white/10 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <input
                value={pkg.name}
                onChange={(e) => updateLocalPkg(pkg.id, { name: e.target.value })}
                className="font-display font-bold text-lg text-white bg-transparent border-b border-white/10 focus:border-blaze-500 focus:outline-none w-full"
              />
              <button
                onClick={() => deletePkg(pkg.id)}
                className="text-zinc-500 hover:text-blaze-400 p-1"
                title="Delete Plan"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-zinc-400">Price (LKR)</label>
                <input
                  type="number"
                  value={pkg.price_lkr}
                  onChange={(e) =>
                    updateLocalPkg(pkg.id, { price_lkr: Number(e.target.value) })
                  }
                  className="w-full rounded-lg bg-black/60 border border-white/10 px-2.5 py-1.5 font-mono text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-zinc-400">Badge</label>
                <input
                  value={pkg.badge}
                  onChange={(e) =>
                    updateLocalPkg(pkg.id, { badge: e.target.value })
                  }
                  className="w-full rounded-lg bg-black/60 border border-white/10 px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-zinc-400">
                  Offer Discount Price
                </label>
                <input
                  type="number"
                  value={pkg.discount_price_lkr ?? ""}
                  onChange={(e) =>
                    updateLocalPkg(pkg.id, {
                      discount_price_lkr: e.target.value
                        ? Number(e.target.value)
                        : null,
                    })
                  }
                  placeholder="Optional"
                  className="w-full rounded-lg bg-black/60 border border-white/10 px-2.5 py-1.5 font-mono text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-zinc-400">Offer Label</label>
                <input
                  value={pkg.offer_label || ""}
                  onChange={(e) =>
                    updateLocalPkg(pkg.id, { offer_label: e.target.value })
                  }
                  placeholder="FLASH SALE"
                  className="w-full rounded-lg bg-black/60 border border-white/10 px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] text-zinc-400">
                Offer Ends At (Auto-Reverts)
              </label>
              <input
                type="datetime-local"
                value={
                  pkg.offer_ends_at
                    ? new Date(pkg.offer_ends_at).toISOString().slice(0, 16)
                    : ""
                }
                onChange={(e) =>
                  updateLocalPkg(pkg.id, {
                    offer_ends_at: e.target.value
                      ? new Date(e.target.value).toISOString()
                      : null,
                  })
                }
                className="w-full rounded-lg bg-black/60 border border-white/10 px-2.5 py-1.5 text-xs text-white"
              />
            </div>

            <textarea
              rows={2}
              value={pkg.description}
              onChange={(e) =>
                updateLocalPkg(pkg.id, { description: e.target.value })
              }
              className="w-full rounded-lg bg-black/60 border border-white/10 p-2 text-xs text-zinc-300"
            />

            {/* Reorderable Features List */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Features (Reorder)</span>
                <button
                  type="button"
                  onClick={() =>
                    updateLocalPkg(pkg.id, {
                      features: [...pkg.features, "New Feature"],
                    })
                  }
                  className="text-blaze-400 hover:underline"
                >
                  + Add Line
                </button>
              </div>
              {pkg.features.map((feat, fIdx) => (
                <div key={fIdx} className="flex items-center gap-1.5">
                  <input
                    value={feat}
                    onChange={(e) => {
                      const copy = [...pkg.features];
                      copy[fIdx] = e.target.value;
                      updateLocalPkg(pkg.id, { features: copy });
                    }}
                    className="flex-1 rounded-lg bg-black/50 border border-white/10 px-2 py-1 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => moveFeature(pkg.id, fIdx, -1)}
                    className="p-1 text-zinc-500 hover:text-white"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveFeature(pkg.id, fIdx, 1)}
                    className="p-1 text-zinc-500 hover:text-white"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between text-xs pt-2">
              <label className="inline-flex items-center gap-1.5 text-zinc-300">
                <input
                  type="checkbox"
                  checked={pkg.active}
                  onChange={(e) =>
                    updateLocalPkg(pkg.id, { active: e.target.checked })
                  }
                  className="accent-blaze-600"
                />
                Visible
              </label>
              <label className="inline-flex items-center gap-1.5 text-zinc-300">
                <input
                  type="checkbox"
                  checked={pkg.is_highlighted}
                  onChange={(e) =>
                    updateLocalPkg(pkg.id, { is_highlighted: e.target.checked })
                  }
                  className="accent-blaze-600"
                />
                Glow VIP
              </label>
              <button
                type="button"
                onClick={() => savePkg(pkg)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blaze-600 px-3 py-1.5 font-semibold text-white"
              >
                <Save className="h-3.5 w-3.5" />
                Save
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Coupons */}
      <div className="glass-card rounded-2xl p-6 border border-white/10 space-y-5">
        <div className="flex items-center gap-2">
          <Tag className="h-5 w-5 text-blaze-400" />
          <h2 className="font-display text-lg font-bold text-white">
            Coupon Codes
          </h2>
        </div>

        <form
          onSubmit={createCoupon}
          className="grid grid-cols-1 sm:grid-cols-5 gap-3"
        >
          <input
            required
            placeholder="CODE (e.g. BLAZE20)"
            value={newCoupon.code}
            onChange={(e) =>
              setNewCoupon({ ...newCoupon, code: e.target.value })
            }
            className="rounded-xl bg-black/60 border border-white/10 px-3 py-2 font-mono text-xs uppercase text-white"
          />
          <select
            value={newCoupon.discountType}
            onChange={(e) =>
              setNewCoupon({
                ...newCoupon,
                discountType: e.target.value as "percent" | "fixed",
              })
            }
            className="rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-xs text-white"
          >
            <option value="percent">Percent (%)</option>
            <option value="fixed">Fixed (LKR)</option>
          </select>
          <input
            type="number"
            required
            min={1}
            value={newCoupon.discountValue}
            onChange={(e) =>
              setNewCoupon({
                ...newCoupon,
                discountValue: Number(e.target.value),
              })
            }
            className="rounded-xl bg-black/60 border border-white/10 px-3 py-2 font-mono text-xs text-white"
          />
          <input
            type="number"
            placeholder="Max uses (optional)"
            value={newCoupon.maxUses}
            onChange={(e) =>
              setNewCoupon({ ...newCoupon, maxUses: e.target.value })
            }
            className="rounded-xl bg-black/60 border border-white/10 px-3 py-2 font-mono text-xs text-white"
          />
          <button
            type="submit"
            className="rounded-xl bg-blaze-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Create Coupon
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {coupons.map((c) => (
            <div
              key={c.id}
              className="rounded-xl bg-black/50 border border-white/10 p-3.5 flex items-center justify-between text-xs"
            >
              <div>
                <p className="font-mono font-bold text-white">{c.code}</p>
                <p className="text-zinc-400">
                  {c.discount_type === "percent"
                    ? `${c.discount_value}% OFF`
                    : `${formatLKR(c.discount_value)} OFF`}{" "}
                  · Used {c.current_uses}
                  {c.max_uses ? `/${c.max_uses}` : ""}
                </p>
              </div>
              <button
                onClick={async () => {
                  await fetch(`/api/admin/packages?id=${c.id}&kind=coupon`, {
                    method: "DELETE",
                  });
                  setCoupons((prev) => prev.filter((x) => x.id !== c.id));
                }}
                className="text-zinc-500 hover:text-blaze-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
