"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useTheme } from "@/components/layout/ThemeProvider";

const navItems = [
  { href: "/", label: "Big Board" },
  { href: "/players", label: "Prospects" },
  { href: "/compare", label: "Compare" },
  { href: "/mock", label: "Mock Draft" },
  { href: "/analytics", label: "Analytics" },
  { href: "/teams", label: "Teams" },
  { href: "/redraft", label: "Redraft" },
];

export default function Header() {
  const pathname = usePathname();
  const { theme, toggle } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header
      className="sticky top-0 z-50 border-b"
      style={{
        background: "var(--header-bg)",
        backdropFilter: "blur(12px)",
        borderColor: "var(--border)",
      }}
    >
      <div className="flex items-center justify-between px-4 md:px-6 h-14 max-w-[1800px] mx-auto">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 group" onClick={() => setMobileOpen(false)}>
          <img
            src="https://i.postimg.cc/rwTDB9vj/Modern-DG-logo-with-gradient-colors.png"
            alt="Draft Gridiron"
            width={40}
            height={40}
            style={{ objectFit: "contain", flexShrink: 0 }}
          />
          <span
            className="text-sm font-black tracking-widest"
            style={{
              fontFamily: "var(--font-orbitron, monospace)",
              color: "var(--accent)",
              textShadow: "0 0 20px rgba(0,229,255,0.5)",
              letterSpacing: "0.12em",
            }}
          >
            DRAFT <span style={{ color: "var(--text)" }}>GRIDIRON</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="px-4 py-1.5 rounded text-sm font-medium tracking-wider transition-all duration-200"
                style={{
                  fontFamily: "var(--font-barlow, sans-serif)",
                  color: isActive ? "var(--accent)" : "var(--text2)",
                  background: isActive ? "rgba(0,229,255,0.1)" : "transparent",
                  borderBottom: isActive ? "1px solid var(--accent)" : "1px solid transparent",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  fontSize: "11px",
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-2">
          {/* Desktop-only items */}
          <span
            className="hidden md:inline text-xs px-2 py-1 rounded"
            style={{
              background: "rgba(255,215,0,0.1)",
              color: "var(--gold)",
              border: "1px solid rgba(255,215,0,0.2)",
              fontFamily: "var(--font-space-mono, monospace)",
              fontSize: "10px",
            }}
          >
            2026 NFL DRAFT
          </span>

          {/* X / Twitter */}
          <a
            href="https://x.com/DraftGridiron"
            target="_blank"
            rel="noopener noreferrer"
            title="Follow @DraftGridiron on X"
            className="hidden md:flex items-center justify-center w-8 h-8 rounded transition-all duration-200"
            style={{
              background: "var(--panel)",
              border: "1px solid var(--border)",
              color: "var(--text2)",
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.253 5.622 5.911-5.622Zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </a>

          {/* Support Creator */}
          <a
            href="https://account.venmo.com/u/bspuds"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all duration-200"
            style={{
              background: "rgba(0,229,255,0.08)",
              border: "1px solid rgba(0,229,255,0.25)",
              color: "var(--accent)",
              fontFamily: "var(--font-barlow, sans-serif)",
              letterSpacing: "0.08em",
              whiteSpace: "nowrap",
            }}
          >
            ♥ Support Creator
          </a>

          {/* Theme toggle */}
          <button
            onClick={toggle}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="flex items-center justify-center w-8 h-8 rounded transition-all duration-200"
            style={{
              background: "var(--panel)",
              border: "1px solid var(--border)",
              color: "var(--text2)",
              fontSize: "15px",
            }}
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>

          {/* Hamburger (mobile only) */}
          <button
            className="md:hidden flex flex-col items-center justify-center w-8 h-8 gap-1.5 rounded transition-all"
            onClick={() => setMobileOpen(!mobileOpen)}
            style={{
              background: mobileOpen ? "rgba(0,229,255,0.1)" : "var(--panel)",
              border: "1px solid var(--border)",
            }}
            aria-label="Menu"
          >
            <span className="block w-4 h-px transition-all" style={{ background: mobileOpen ? "var(--accent)" : "var(--text2)", transform: mobileOpen ? "rotate(45deg) translate(2px, 2px)" : "none" }} />
            <span className="block w-4 h-px transition-all" style={{ background: mobileOpen ? "var(--accent)" : "var(--text2)", opacity: mobileOpen ? 0 : 1 }} />
            <span className="block w-4 h-px transition-all" style={{ background: mobileOpen ? "var(--accent)" : "var(--text2)", transform: mobileOpen ? "rotate(-45deg) translate(2px, -2px)" : "none" }} />
          </button>
        </div>
      </div>

      {/* Mobile nav dropdown */}
      {mobileOpen && (
        <div
          className="md:hidden border-t"
          style={{ background: "var(--bg)", borderColor: "var(--border)" }}
        >
          <nav className="flex flex-col py-2">
            {navItems.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="px-6 py-3 text-sm font-semibold uppercase tracking-wider transition-all"
                  style={{
                    fontFamily: "var(--font-barlow, sans-serif)",
                    color: isActive ? "var(--accent)" : "var(--text2)",
                    background: isActive ? "rgba(0,229,255,0.06)" : "transparent",
                    borderLeft: isActive ? "2px solid var(--accent)" : "2px solid transparent",
                    letterSpacing: "0.1em",
                    fontSize: "12px",
                  }}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="px-6 py-3 flex items-center gap-3 border-t mt-1" style={{ borderColor: "var(--border)" }}>
              <a
                href="https://x.com/DraftGridiron"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-xs"
                style={{ color: "var(--text3)" }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.253 5.622 5.911-5.622Zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
                @DraftGridiron
              </a>
              <a
                href="https://account.venmo.com/u/bspuds"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs"
                style={{ color: "var(--accent)" }}
              >
                ♥ Support Creator
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
