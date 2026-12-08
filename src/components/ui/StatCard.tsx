"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  delta?: string;
  deltaPositive?: boolean;
  icon?: React.ReactNode;
  highlight?: boolean;
  className?: string;
}

export function StatCard({
  label,
  value,
  delta,
  deltaPositive = true,
  icon,
  highlight = false,
  className,
}: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "rounded-2xl p-5 transition-all duration-200",
        highlight
          ? "glass-card-red shadow-blaze-sm"
          : "glass-card hover:border-white/15",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
          {label}
        </span>
        {icon && (
          <div className="h-8 w-8 rounded-lg bg-blaze-600/15 border border-blaze-500/30 flex items-center justify-center text-blaze-400">
            {icon}
          </div>
        )}
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <span className="font-mono text-2xl font-bold text-white tabular-nums">
          {value}
        </span>
        {delta && (
          <span
            className={cn(
              "font-mono text-xs px-2 py-0.5 rounded-full border",
              deltaPositive
                ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/30"
                : "text-blaze-400 bg-blaze-500/10 border-blaze-500/30"
            )}
          >
            {delta}
          </span>
        )}
      </div>
    </motion.div>
  );
}
