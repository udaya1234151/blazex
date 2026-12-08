import React from "react";
import { requireMember } from "@/lib/auth";
import { getActivePackages, getSiteSettings } from "@/lib/data";
import { PricingSection } from "@/components/landing/PricingSection";

export const dynamic = "force-dynamic";

export default async function UpgradePage() {
  const auth = await requireMember();
  const [packages, settings] = await Promise.all([
    getActivePackages(),
    getSiteSettings(),
  ]);

  return (
    <div className="space-y-4">
      <PricingSection
        packages={packages}
        settings={settings}
        userEmail={auth.email}
        userName={auth.profile.full_name}
      />
    </div>
  );
}
