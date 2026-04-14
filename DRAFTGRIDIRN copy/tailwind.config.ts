import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "#050810",
        bg2: "#080d1a",
        panel: "#0f1929",
        border: "#1e2f4a",
        border2: "#243756",
        accent: "#00e5ff",
        accent2: "#ff3d57",
        accent3: "#7fff00",
        gold: "#ffd700",
        "dg-text": "#e8edf5",
        text2: "#8fa3bf",
        text3: "#4a6080",
      },
      fontFamily: {
        orbitron: ["var(--font-orbitron)", "monospace"],
        barlow: ["var(--font-barlow)", "Arial Narrow", "sans-serif"],
        "space-mono": ["var(--font-space-mono)", "Courier New", "monospace"],
      },
      backgroundImage: {
        "grid-pattern":
          "linear-gradient(rgba(0,229,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,229,255,0.03) 1px, transparent 1px)",
      },
      backgroundSize: {
        grid: "50px 50px",
      },
      animation: {
        "fade-in-up": "fadeInUp 0.4s ease forwards",
        "bar-fill": "barFill 0.6s ease forwards",
        scanlines: "scanlines 10s linear infinite",
      },
      keyframes: {
        fadeInUp: {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        barFill: {
          from: { width: "0%" },
          to: { width: "var(--target-width)" },
        },
        scanlines: {
          "0%": { backgroundPosition: "0 0" },
          "100%": { backgroundPosition: "0 100px" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
