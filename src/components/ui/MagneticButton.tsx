"use client";

import React, { useRef, useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface MagneticButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
  children: React.ReactNode;
}

export function MagneticButton({
  variant = "primary",
  className,
  children,
  ...props
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.18;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.18;
    setPos({ x: dx, y: dy });
  };

  const reset = () => setPos({ x: 0, y: 0 });

  const styles =
    variant === "primary"
      ? "bg-gradient-to-r from-blaze-600 to-blaze-500 text-white shadow-blaze-md hover:shadow-blaze-lg border border-blaze-400/50"
      : variant === "secondary"
      ? "bg-white/[0.04] hover:bg-white/[0.08] text-white border border-white/15 hover:border-blaze-500/50"
      : "text-zinc-300 hover:text-white hover:bg-white/5";

  return (
    <motion.button
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={reset}
      animate={{ x: pos.x, y: pos.y }}
      transition={{ type: "spring", stiffness: 260, damping: 18, mass: 0.4 }}
      whileTap={{ scale: 0.97 }}
      className={cn(
        "relative inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-colors duration-200 overflow-hidden group cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
        styles,
        className
      )}
      {...(props as Record<string, unknown>)}
    >
      {variant === "primary" && (
        <span className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
      )}
      <span className="relative z-10 inline-flex items-center gap-2">
        {children}
      </span>
    </motion.button>
  );
}
