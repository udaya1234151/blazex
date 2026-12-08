"use client";

import { useEffect } from "react";

export function ClientProtection() {
  useEffect(() => {
    const onContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      // Block F12
      if (e.key === "F12") {
        e.preventDefault();
        return;
      }

      // Block Ctrl+U (View Source), Ctrl+S (Save Page)
      if (ctrlOrMeta && (key === "u" || key === "s")) {
        e.preventDefault();
        return;
      }

      // Block Ctrl+Shift+I / J / C (DevTools / Console / Inspect)
      if (ctrlOrMeta && e.shiftKey && (key === "i" || key === "j" || key === "c")) {
        e.preventDefault();
        return;
      }

      // Block Cmd+Option+I / J / U on macOS
      if (e.metaKey && e.altKey && (key === "i" || key === "j" || key === "u" || key === "c")) {
        e.preventDefault();
      }
    };

    document.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("keydown", onKeyDown, true);

    return () => {
      document.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, []);

  return null;
}
