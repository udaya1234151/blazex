"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  Clock,
  Cpu,
  Flame,
  LineChart,
  Scale,
  Target,
} from "lucide-react";
import { TiltCard } from "@/components/ui/TiltCard";
import type { LandingContent } from "@/types/database";

const ICON_MAP: Record<string, React.ReactNode> = {
  pulse: <Activity className="h-5 w-5" />,
  quantum: <Cpu className="h-5 w-5" />,
  "safe-a-plus": <Flame className="h-5 w-5" />,
  "order-book": <BarChart3 className="h-5 w-5" />,
  "money-manager": <Scale className="h-5 w-5" />,
  "position-tracker": <Target className="h-5 w-5" />,
  worker: <Clock className="h-5 w-5" />,
  overlays: <LineChart className="h-5 w-5" />,
};

export function BentoFeatures({
  features,
}: {
  features: LandingContent["features"];
}) {
  return (
    <section id="features" className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="font-mono text-xs uppercase tracking-[0.25em] text-blaze-400">
            TERMINAL ARCHITECTURE
          </span>
          <h2 className="mt-3 font-display text-3xl sm:text-5xl font-bold text-white tracking-tight">
            Eight Tactical Modules.{" "}
            <span className="text-zinc-500">Zero Guesswork.</span>
          </h2>
          <p className="mt-4 text-sm sm:text-base text-zinc-400 leading-relaxed">
            Built specifically for Binance USDT-M Futures traders who demand
            multi-factor confluence, disciplined position sizing, and autonomous
            hourly scanning.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((feat, idx) => (
            <motion.div
              key={feat.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.05 }}
              className={
                feat.span === "wide" ? "md:col-span-2" : "md:col-span-1"
              }
            >
              <TiltCard
                glowRed={feat.id === "safe-a-plus" || feat.id === "quantum"}
                className="h-full p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="h-10 w-10 rounded-xl bg-blaze-600/15 border border-blaze-500/35 flex items-center justify-center text-blaze-400">
                    {ICON_MAP[feat.id] || <Cpu className="h-5 w-5" />}
                  </div>
                  <span className="font-mono text-[10px] tracking-widest uppercase px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/10 text-zinc-400">
                    {feat.tag}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-lg font-bold text-white">
                  {feat.title}
                </h3>
                <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                  {feat.description}
                </p>
              </TiltCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
