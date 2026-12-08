import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BlazeX Signals — Binance Futures Terminal",
    short_name: "BlazeX",
    description:
      "Aggressive Binance Futures crypto signal and 14-module Quantum Scanner terminal by BlazeX Software Solutions.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#050505",
    theme_color: "#E10600",
    orientation: "portrait",
    icons: [
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
