"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  Copy,
  Crown,
  FileText,
  Flame,
  MessageCircle,
  Tag,
  X,
} from "lucide-react";
import type { PackagePlan, SiteSettings } from "@/types/database";
import {
  buildWhatsAppQuotationText,
  buildWhatsAppUrl,
  cn,
  formatLKR,
} from "@/lib/utils";
import { TiltCard } from "@/components/ui/TiltCard";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { useToast } from "@/components/providers/ToastProvider";
import { useLanguage } from "@/components/providers/LanguageProvider";

export function PricingSection({
  packages,
  settings,
  userEmail,
  userName,
}: {
  packages: PackagePlan[];
  settings: SiteSettings;
  userEmail?: string;
  userName?: string;
}) {
  const { toast } = useToast();
  const { t } = useLanguage();
  const [selectedPkg, setSelectedPkg] = useState<PackagePlan | null>(null);
  const [quotationRef, setQuotationRef] = useState("");
  const [guestName, setGuestName] = useState(userName || "");
  const [guestEmail, setGuestEmail] = useState(userEmail || "");
  const [guestPhone, setGuestPhone] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [copiedQuote, setCopiedQuote] = useState(false);
  const [discountInfo, setDiscountInfo] = useState<{
    valid: boolean;
    finalPrice: number;
    code: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const getEffectivePrice = (pkg: PackagePlan) => {
    const offerActive =
      pkg.discount_price_lkr !== null &&
      pkg.discount_price_lkr >= 0 &&
      (!pkg.offer_ends_at || new Date(pkg.offer_ends_at).getTime() > Date.now());
    return offerActive ? (pkg.discount_price_lkr as number) : pkg.price_lkr;
  };

  const getDurationLabel = (pkg: PackagePlan) =>
    pkg.is_lifetime
      ? "Lifetime VIP Access"
      : `${pkg.duration_days || 30} Days Access`;

  const applyCoupon = async () => {
    if (!selectedPkg || !couponCode.trim()) return;
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponCode.trim().toUpperCase(),
          packageId: selectedPkg.id,
          basePrice: getEffectivePrice(selectedPkg),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setDiscountInfo(null);
        toast({ type: "error", title: json.error || "Invalid coupon" });
        return;
      }
      setDiscountInfo({
        valid: true,
        finalPrice: json.finalPrice,
        code: json.code,
      });
      toast({
        type: "success",
        title: `Coupon ${json.code} applied`,
        description: `Quotation updated: ${formatLKR(json.finalPrice)}`,
      });
    } catch {
      toast({ type: "error", title: "Could not validate coupon" });
    }
  };

  const quotationPayload = useMemo(() => {
    if (!selectedPkg) return null;
    const base = getEffectivePrice(selectedPkg);
    const finalPrice = discountInfo ? discountInfo.finalPrice : base;
    return {
      quotationRef: quotationRef || "QTN-BLAZEX",
      planName: selectedPkg.name,
      durationLabel: getDurationLabel(selectedPkg),
      email: guestEmail.trim(),
      customerName: guestName.trim(),
      customerPhone: guestPhone.trim(),
      listPriceLkr: selectedPkg.price_lkr,
      finalPriceLkr: finalPrice,
      couponCode: discountInfo ? discountInfo.code : "",
      offerLabel:
        base < selectedPkg.price_lkr ? selectedPkg.offer_label || "Promo" : "",
      features: selectedPkg.features,
    };
  }, [selectedPkg, quotationRef, discountInfo, guestEmail, guestName, guestPhone]);

  const handleCopyQuotation = async () => {
    if (!quotationPayload) return;
    const text = buildWhatsAppQuotationText(quotationPayload);
    await navigator.clipboard.writeText(text);
    setCopiedQuote(true);
    toast({ type: "success", title: "Official quotation copied" });
    setTimeout(() => setCopiedQuote(false), 1800);
  };

  const handleCheckout = async (pkg: PackagePlan, emailToUse: string) => {
    if (!quotationPayload) return;
    setSubmitting(true);
    try {
      await fetch("/api/payment-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId: pkg.id,
          packageName: pkg.name,
          amountLkr: quotationPayload.finalPriceLkr,
          email: emailToUse,
          name: guestName.trim(),
          phone: guestPhone.trim(),
          couponCode: quotationPayload.couponCode || "",
          quotationRef: quotationPayload.quotationRef,
        }),
      });
    } catch {
      // Non-blocking: still open WhatsApp with the quotation
    } finally {
      setSubmitting(false);
    }

    const waUrl = buildWhatsAppUrl(
      settings.whatsapp_primary || "94774337016",
      quotationPayload
    );
    window.open(waUrl, "_blank", "noopener,noreferrer");
    toast({
      type: "success",
      title: `Quotation ${quotationPayload.quotationRef} sent to WhatsApp`,
      description:
        "Complete payment on WhatsApp. Admin will activate your Premium access promptly.",
    });
    setSelectedPkg(null);
  };

  const onBuyClick = (pkg: PackagePlan) => {
    setDiscountInfo(null);
    setCouponCode("");
    setCopiedQuote(false);
    setQuotationRef(
      `QTN-${Date.now().toString(36).toUpperCase().slice(-6)}`
    );
    setSelectedPkg(pkg);
    if (userEmail) setGuestEmail(userEmail);
    if (userName) setGuestName(userName);
  };

  return (
    <section id="pricing" className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <span className="font-mono text-xs uppercase tracking-[0.25em] text-blaze-400">
            MEMBERSHIP PLANS
          </span>
          <h2 className="mt-3 font-display text-3xl sm:text-5xl font-bold text-white">
            Unlock the Full Quantum Arsenal
          </h2>
          <p className="mt-4 text-sm sm:text-base text-zinc-400">
            Transparent LKR pricing. Click Buy via WhatsApp to generate your
            instant official quotation and send it directly to our activation desk.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {packages.map((pkg, idx) => {
            const effectivePrice = getEffectivePrice(pkg);
            const hasDiscount = effectivePrice < pkg.price_lkr;
            const isVip = pkg.is_highlighted || pkg.is_lifetime;

            return (
              <motion.div
                key={pkg.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
              >
                <TiltCard
                  glowRed={isVip}
                  className={cn(
                    "h-full p-7 flex flex-col justify-between",
                    isVip && "border-blaze-500/60 shadow-blaze-md"
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xl font-bold text-white">
                        {pkg.name}
                      </span>
                      {pkg.badge && (
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider",
                            isVip
                              ? "bg-gradient-to-r from-blaze-600 to-blaze-500 text-white shadow-blaze-sm"
                              : "bg-white/10 text-zinc-200 border border-white/10"
                          )}
                        >
                          {isVip ? (
                            <Crown className="h-3 w-3" />
                          ) : (
                            <Flame className="h-3 w-3 text-blaze-400" />
                          )}
                          {pkg.badge}
                        </span>
                      )}
                    </div>

                    <p className="mt-3 text-sm text-zinc-400 min-h-[42px]">
                      {pkg.description}
                    </p>

                    <div className="mt-6 flex items-baseline gap-3">
                      <span className="font-mono text-3xl sm:text-4xl font-bold text-white">
                        {formatLKR(effectivePrice)}
                      </span>
                      {hasDiscount && (
                        <span className="font-mono text-sm text-zinc-500 line-through">
                          {formatLKR(pkg.price_lkr)}
                        </span>
                      )}
                    </div>

                    {pkg.offer_label && hasDiscount && (
                      <div className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-mono text-emerald-400">
                        <Tag className="h-3 w-3" />
                        {pkg.offer_label}
                        {pkg.offer_ends_at &&
                          ` · Ends ${new Date(pkg.offer_ends_at).toLocaleDateString()}`}
                      </div>
                    )}

                    <ul className="mt-6 space-y-3 border-t border-white/10 pt-6">
                      {pkg.features.map((feat, fIdx) => (
                        <li
                          key={fIdx}
                          className="flex items-start gap-2.5 text-sm text-zinc-300"
                        >
                          <Check className="h-4 w-4 text-blaze-400 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-8">
                    <MagneticButton
                      type="button"
                      variant={isVip ? "primary" : "secondary"}
                      onClick={() => onBuyClick(pkg)}
                      className="w-full py-3.5"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>{t.ctaBuyNow}</span>
                    </MagneticButton>
                  </div>
                </TiltCard>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Buy via WhatsApp Official Quotation Modal */}
      {selectedPkg && quotationPayload && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center p-4 overflow-y-auto">
          <div
            onClick={() => setSelectedPkg(null)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <div className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto glass-card-red rounded-2xl p-4 sm:p-6 border border-blaze-500/40 shadow-2xl my-auto">
            <div className="flex items-start justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-blaze-400">
                  <FileText className="h-3 w-3" />
                  WHATSAPP QUOTATION · {quotationPayload.quotationRef}
                </span>
                <h3 className="font-display text-xl font-bold text-white mt-0.5">
                  Buy via WhatsApp — {selectedPkg.name}
                </h3>
              </div>
              <button
                onClick={() => setSelectedPkg(null)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Live Official Quotation Summary */}
            <div className="mt-4 rounded-xl bg-black/70 border border-white/10 p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between text-zinc-400">
                <span>Package & Duration</span>
                <span className="text-white font-semibold">
                  {selectedPkg.name} ({quotationPayload.durationLabel})
                </span>
              </div>
              <div className="flex items-center justify-between text-zinc-400">
                <span>List Price</span>
                <span className="font-mono text-zinc-300">
                  {formatLKR(quotationPayload.listPriceLkr)}
                </span>
              </div>
              {quotationPayload.finalPriceLkr < quotationPayload.listPriceLkr && (
                <div className="flex items-center justify-between text-emerald-400">
                  <span>
                    Discount{" "}
                    {quotationPayload.couponCode
                      ? `(${quotationPayload.couponCode})`
                      : ""}
                  </span>
                  <span className="font-mono">
                    -
                    {formatLKR(
                      quotationPayload.listPriceLkr -
                        quotationPayload.finalPriceLkr
                    )}
                  </span>
                </div>
              )}
              <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                <span className="text-zinc-300 font-semibold">
                  Total Quotation Amount
                </span>
                <span className="font-mono text-xl font-bold text-white">
                  {formatLKR(quotationPayload.finalPriceLkr)}
                </span>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!guestEmail.trim()) {
                  toast({
                    type: "error",
                    title: "Account email required",
                    description:
                      "Enter your BlazeX account email so admin can upgrade you.",
                  });
                  return;
                }
                handleCheckout(selectedPkg, guestEmail.trim());
              }}
              className="mt-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    BlazeX Account Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="trader@example.com"
                    className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-blaze-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Kavinda Perera"
                    className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-blaze-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    WhatsApp Number
                  </label>
                  <input
                    type="tel"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="077XXXXXXX"
                    className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-blaze-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    Coupon Code
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder="BLAZE10"
                      className="flex-1 min-w-0 rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-xs font-mono uppercase text-white focus:outline-none focus:border-blaze-500"
                    />
                    <button
                      type="button"
                      onClick={applyCoupon}
                      className="rounded-xl bg-white/10 hover:bg-white/15 px-3 py-2 text-xs font-semibold text-white transition shrink-0"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              </div>

              {/* WhatsApp Message Preview */}
              <div className="rounded-xl bg-black/50 border border-white/[0.08] p-3">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    WhatsApp Quotation Message Preview
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyQuotation}
                    className="inline-flex items-center gap-1 text-[11px] font-mono text-blaze-400 hover:text-white transition"
                  >
                    {copiedQuote ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy Quotation
                      </>
                    )}
                  </button>
                </div>
                <pre className="text-[11px] font-mono text-zinc-300 whitespace-pre-wrap max-h-28 overflow-y-auto leading-relaxed">
                  {buildWhatsAppQuotationText(quotationPayload)}
                </pre>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 py-3 text-sm font-semibold text-white shadow-blaze-md hover:shadow-blaze-lg transition disabled:opacity-50"
              >
                <MessageCircle className="h-4 w-4" />
                {submitting
                  ? "Generating Quotation..."
                  : "Send Quotation via WhatsApp"}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
