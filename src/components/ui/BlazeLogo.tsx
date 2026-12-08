"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function BlazeLogo({
  size = "md",
  showText = true,
  className,
}: {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  className?: string;
}) {
  const dims =
    size === "sm" ? "h-7 w-7" : size === "lg" ? "h-12 w-12" : "h-9 w-9";

  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <motion.div
        whileHover={{ scale: 1.06, rotate: -2 }}
        className={cn(
          "relative flex items-center justify-center rounded-xl bg-gradient-to-br from-blaze-500/20 to-black border border-blaze-500/40 shadow-blaze-sm",
          dims
        )}
      >
        <svg
          viewBox="0 0 64 64"
          className="h-[72%] w-[72%] drop-shadow-[0_0_10px_rgba(255,45,45,0.8)]"
          fill="none"
        >
          <path
            d="M35 6C35 6 51 20 51 37C51 48.0457 42.0457 57 31 57C19.9543 57 11 48.0457 11 37C11 29.2 15.1 22.8 19.3 18.5C19.3 24.2 22.4 27.3 25 27.3C23.1 19.5 27.5 10.6 35 6Z"
            fill="url(#blazex-flame-grad)"
          />
          <path
            d="M32 27C32 27 39.5 34 39.5 42C39.5 46.6944 35.6944 50.5 31 50.5C26.3056 50.5 22.5 46.6944 22.5 42C22.5 37.6 25 34 27.5 31.5C27.5 34.5 29.3 36.4 30.8 36.4C29.7 32.8 30.6 29 32 27Z"
            fill="#050505"
          />
          <defs>
            <linearGradient
              id="blazex-flame-grad"
              x1="11"
              y1="6"
              x2="51"
              y2="57"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#FF5E5E" />
              <stop offset="0.45" stopColor="#FF2D2D" />
              <stop offset="1" stopColor="#990400" />
            </linearGradient>
          </defs>
        </svg>
      </motion.div>
      {showText && (
        <div className="flex flex-col leading-none">
          <span className="font-display font-bold tracking-tight text-white text-base sm:text-lg">
            BLAZE<span className="text-blaze-500">X</span>
          </span>
          <span className="font-mono text-[9px] uppercase tracking-[0.26em] text-zinc-400">
            SIGNALS
          </span>
        </div>
      )}
    </div>
  );
}
