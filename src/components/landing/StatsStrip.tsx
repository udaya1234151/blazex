"use client";

import React from "react";
import { motion } from "framer-motion";
import { CountUpStat } from "@/components/ui/CountUpStat";
import type { LandingContent } from "@/types/database";

export function StatsStrip({ stats }: { stats: LandingContent["stats"] }) {
  return (
    <section className="py-8 border-y border-white/[0.07] bg-white/[0.015]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.08 }}
              className="relative glass-card rounded-2xl p-5 border border-white/[0.07]"
            >
              <div className="font-mono text-2xl sm:text-3xl font-bold text-white flex items-baseline gap-1.5">
                <span className="text-gradient-fire">
                  <CountUpStat value={stat.value} />
                </span>
                {stat.suffix && (
                  <span className="text-xs uppercase tracking-wider text-zinc-400">
                    {stat.suffix}
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-sm font-semibold text-white">
                {stat.label}
              </p>
              <p className="mt-0.5 text-xs text-zinc-500">{stat.detail}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
