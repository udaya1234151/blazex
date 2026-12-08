import React from "react";
import { requireMember } from "@/lib/auth";
import { MoneyManager } from "@/components/dashboard/MoneyManager";

export const dynamic = "force-dynamic";

export default async function ToolsPage() {
  await requireMember();
  return (
    <div className="space-y-6">
      <div>
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-blaze-400">
          RISK & POSITION SUITE
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
          Trading Tools
        </h1>
      </div>
      <MoneyManager />
    </div>
  );
}
