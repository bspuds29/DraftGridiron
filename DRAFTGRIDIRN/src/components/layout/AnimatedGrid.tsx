"use client";

import { useTheme } from "@/components/layout/ThemeProvider";

export default function AnimatedGrid() {
  const { theme } = useTheme();
  if (theme === "light") return null;

  return (
    <>
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          backgroundImage:
            "linear-gradient(rgba(0,229,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,229,255,0.03) 1px, transparent 1px)",
          backgroundSize: "50px 50px",
        }}
      />
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 40%, rgba(5,8,16,0.7) 100%)",
        }}
      />
    </>
  );
}
