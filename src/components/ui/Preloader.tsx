"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BlazeLogo } from "@/components/ui/BlazeLogo";

export function Preloader() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 750);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35, ease: "easeOut" } }}
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#050505]"
        >
          <div className="relative flex flex-col items-center gap-5">
            <motion.div
              initial={{ scale: 0.78, opacity: 0 }}
              animate={{ scale: [0.85, 1.06, 1], opacity: 1 }}
              transition={{ duration: 0.55, ease: "easeOut" }}
              className="relative"
            >
              <div className="absolute -inset-6 rounded-full bg-blaze-600/25 blur-2xl animate-pulse" />
              <BlazeLogo size="lg" showText={false} />
            </motion.div>
            <div className="flex flex-col items-center gap-2">
              <span className="font-display text-sm tracking-[0.32em] uppercase text-white font-semibold">
                Blaze<span className="text-blaze-500">X</span> Terminal
              </span>
              <div className="h-0.5 w-36 bg-zinc-800 rounded-full overflow-hidden">
                <motion.div
                  initial={{ x: "-100%" }}
                  animate={{ x: "0%" }}
                  transition={{ duration: 0.65, ease: "easeInOut" }}
                  className="h-full w-full bg-gradient-to-r from-blaze-700 via-blaze-500 to-white"
                />
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
