"use client";

import React, { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";

export function CountUpStat({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-40px" });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (!isInView) return;

    // Support pure integers like "14" or ratios like "20/20" or "0-20" or "1H"
    const match = value.match(/^(\d+)$/);
    if (match) {
      const target = parseInt(match[1], 10);
      let start = 0;
      const duration = 800;
      const startTime = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        start = Math.round(target * eased);
        setDisplay(String(start));
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      return;
    }

    const ratioMatch = value.match(/^(\d+)\/(\d+)$/);
    if (ratioMatch) {
      const a = parseInt(ratioMatch[1], 10);
      const b = parseInt(ratioMatch[2], 10);
      const duration = 850;
      const startTime = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplay(`${Math.round(a * eased)}/${b}`);
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      return;
    }

    setDisplay(value);
  }, [isInView, value]);

  return (
    <span ref={ref} className="font-mono tabular-nums">
      {display}
    </span>
  );
}
