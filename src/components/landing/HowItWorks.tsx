"use client";

import React from "react";
import { motion } from "framer-motion";
import type { LandingContent } from "@/types/database";

export function HowItWorks({
  steps,
}: {
  steps: LandingContent["how_it_works"];
}) {
  return (
    <section className="py-20 border-t border-white/[0.06] bg-white/[0.01]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <span className="font-mono text-xs uppercase tracking-[0.25em] text-blaze-400">
            EXECUTION WORKFLOW
          </span>
          <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold text-white">
            From Sign-Up to First Strike in 60 Seconds
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 relative">
          {steps.map((s, idx) => (
            <motion.div
              key={s.step}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.12 }}
              className="glass-card rounded-2xl p-7 border border-white/10 relative overflow-hidden group hover:border-blaze-500/40 transition"
            >
              <span className="font-mono text-5xl font-bold text-blaze-500/15 group-hover:text-blaze-500/30 transition absolute top-4 right-5">
                {s.step}
              </span>
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-blaze-600/20 border border-blaze-500/40 font-mono text-xs font-bold text-blaze-400">
                {s.step}
              </div>
              <h3 className="mt-5 font-display text-xl font-bold text-white">
                {s.title}
              </h3>
              <p className="mt-2.5 text-sm text-zinc-400 leading-relaxed">
                {s.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
