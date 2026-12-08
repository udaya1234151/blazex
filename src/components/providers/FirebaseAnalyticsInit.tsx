"use client";

import { useEffect } from "react";
import { initClientAnalytics } from "@/lib/firebase/client";

export function FirebaseAnalyticsInit() {
  useEffect(() => {
    initClientAnalytics().catch(() => {});
  }, []);
  return null;
}
