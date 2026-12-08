import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: "#050505",
        graphite: {
          950: "#09090B",
          900: "#0D0D10",
          850: "#121216",
          800: "#17171C",
          700: "#22222A",
        },
        blaze: {
          400: "#FF4D4D",
          500: "#FF2D2D",
          600: "#E10600",
          700: "#B30500",
          900: "#3B0404",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-space-grotesk)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      backgroundImage: {
        "blaze-gradient": "linear-gradient(135deg, #E10600 0%, #FF2D2D 100%)",
        "blaze-radial":
          "radial-gradient(circle at center, rgba(225,6,0,0.22) 0%, rgba(5,5,5,0) 70%)",
        "grid-pattern":
          "linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)",
      },
      boxShadow: {
        "blaze-sm": "0 0 18px -4px rgba(225, 6, 0, 0.45)",
        "blaze-md": "0 0 36px -6px rgba(255, 45, 45, 0.5)",
        "blaze-lg": "0 0 70px -12px rgba(225, 6, 0, 0.65)",
      },
      animation: {
        "marquee": "marquee 34s linear infinite",
        "pulse-slow": "pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "scanline": "scanline 6s linear infinite",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(-50%)" },
        },
        scanline: {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(1000%)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
