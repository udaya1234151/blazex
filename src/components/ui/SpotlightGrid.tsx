"use client";

import React, { useEffect, useState } from "react";

export function SpotlightGrid() {
  const [mouse, setMouse] = useState({ x: 50, y: 20 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      setMouse({
        x: (e.clientX / window.innerWidth) * 100,
        y: (e.clientY / window.innerHeight) * 100,
      });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Subtle architectural grid */}
      <div
        className="absolute inset-0 bg-grid-pattern bg-[length:44px_44px] opacity-65"
        style={{
          maskImage:
            "radial-gradient(ellipse 80% 70% at 50% 25%, #000 35%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 80% 70% at 50% 25%, #000 35%, transparent 100%)",
        }}
      />
      {/* Cursor-follow red spotlight */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          background: `radial-gradient(620px circle at ${mouse.x}% ${mouse.y}%, rgba(225, 6, 0, 0.13), transparent 65%)`,
        }}
      />
      {/* Top atmospheric glow */}
      <div className="absolute -top-44 left-1/2 -translate-x-1/2 h-96 w-[840px] rounded-full bg-blaze-600/15 blur-[130px]" />
      {/* Noise grain */}
      <div className="absolute inset-0 bg-noise" />
    </div>
  );
}
