"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function TiltCard({
  children,
  className,
  glowRed = false,
}: {
  children: React.ReactNode;
  className?: string;
  glowRed?: boolean;
}) {
  const [rotate, setRotate] = useState({ x: 0, y: 0 });
  const [spot, setSpot] = useState({ x: 50, y: 50, active: false });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setRotate({
      x: (0.5 - py) * 7,
      y: (px - 0.5) * 7,
    });
    setSpot({ x: px * 100, y: py * 100, active: true });
  };

  const onLeave = () => {
    setRotate({ x: 0, y: 0 });
    setSpot((s) => ({ ...s, active: false }));
  };

  return (
    <motion.div
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      animate={{ rotateX: rotate.x, rotateY: rotate.y }}
      transition={{ type: "spring", stiffness: 220, damping: 20 }}
      style={{ transformStyle: "preserve-3d" }}
      className={cn(
        "relative rounded-2xl overflow-hidden transition-colors duration-300",
        glowRed ? "glass-card-red shadow-blaze-sm" : "glass-card",
        className
      )}
    >
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(380px circle at ${spot.x}% ${spot.y}%, rgba(255,45,45,0.16), transparent 65%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}
