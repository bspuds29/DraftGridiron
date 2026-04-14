"use client";

import { useTheme } from "@/components/layout/ThemeProvider";

export default function ScanlineOverlay() {
  const { theme } = useTheme();
  if (theme === "light") return null;

  return (
    <div
      className="fixed inset-0 pointer-events-none z-[9999]"
      style={{
        background:
          "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.12) 2px, rgba(0,0,0,0.12) 4px)",
      }}
    />
  );
}
