"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import MoreMenu from "@/components/layout/MoreMenu";
import { useTheme } from "@/components/layout/ThemeProvider";
import { CloseIcon, HeartIcon, MenuIcon, MoonIcon, SunIcon, XLogoIcon } from "@/components/ui/icons";
import { useEscapeKey } from "@/hooks/useEscapeKey";
import { DRAFT_YEAR } from "@/lib/site";

const NAV_ITEMS = [
  { href: "/", label: "Big Board" },
  { href: "/players", label: "Prospects" },
  { href: "/mock", label: "Mock Draft" },
  { href: "/declarations", label: "Who's In" },
  { href: "/teams", label: "Teams" },
  { href: "/guess", label: "Who's that Prospect?" },
];

/** Behind "More" on a computer. Phones list every page. */
const MORE_ITEMS = [
  { href: "/following", label: "Players You Follow" },
  { href: "/this-or-that", label: "This or That" },
  { href: "/colleges", label: "Colleges" },
  { href: "/watch", label: "Who to Watch" },
  { href: "/trends", label: "Trends" },
  { href: "/trade", label: "Trade Calculator" },
  { href: "/combine", label: "Is That a Good 40?" },
  { href: "/compare", label: "Compare" },
  { href: "/analytics", label: "Analytics" },
  { href: "/how-we-did", label: "How We Did" },
  { href: "/redraft", label: "Redraft" },
];

const X_URL = "https://x.com/DraftGridiron";
const SUPPORT_URL = "https://ko-fi.com/bspuds";

/** `bowlSeason` is false once the last game has been played, and the page about them leaves the menu. */
export default function Header({ bowlSeason }: { bowlSeason: boolean }) {
  const pathname = usePathname();
  const { theme, toggle } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  const moreItems = bowlSeason ? MORE_ITEMS : MORE_ITEMS.filter((item) => item.href !== "/watch");
  useEscapeKey(menuOpen, closeMenu);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="site-header sticky top-0 z-50 border-b">
      <div className="flex items-center justify-between gap-4 px-4 lg:px-6 h-[55px] max-w-[1800px] mx-auto whitespace-nowrap">
        <Link href="/" className="flex items-center gap-2 flex-shrink-0" onClick={closeMenu}>
          <img
            src="https://i.postimg.cc/rwTDB9vj/Modern-DG-logo-with-gradient-colors.png"
            alt=""
            width={40}
            height={40}
            className="object-contain"
          />
          <span
            className="text-base font-black tracking-[0.12em] max-[359px]:text-[13px] max-[359px]:tracking-normal"
            style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--accent)" }}
          >
            DRAFT <span style={{ color: "var(--text)" }}>GRIDIRON</span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden lg:flex items-center gap-1">
          {NAV_ITEMS.map(({ href, label }) => (
            <Link key={href} href={href} aria-current={isActive(href) ? "page" : undefined} className="nav-link">
              {label}
            </Link>
          ))}
          <MoreMenu items={moreItems} isActive={isActive} />
        </nav>

        <div className="flex items-center gap-2">
          <span
            className="hidden min-[1400px]:inline text-[15px] px-2 py-1 rounded"
            style={{
              background: "rgba(255,215,0,0.1)",
              color: "var(--gold)",
              border: "1px solid rgba(255,215,0,0.2)",
            }}
          >
            {DRAFT_YEAR} NFL Draft
          </span>
          <a href={X_URL} target="_blank" rel="noopener noreferrer" aria-label="Follow @DraftGridiron on X" className="icon-button hidden lg:flex">
            <XLogoIcon />
          </a>
          <a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer" aria-label="Support the site" className="support-link hidden lg:flex">
            <HeartIcon /> <span className="hidden xl:inline">Support the site</span>
          </a>
          <button onClick={toggle} aria-label="Toggle light and dark theme" className="icon-button flex">
            {theme === "dark" ? <SunIcon size={16} /> : <MoonIcon size={16} />}
          </button>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className="icon-button flex lg:hidden"
          >
            {menuOpen ? <CloseIcon size={18} /> : <MenuIcon size={18} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="mobile-menu" className="lg:hidden border-t" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
          <nav aria-label="Main" className="flex flex-col py-2">
            {[...NAV_ITEMS, ...moreItems].map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                onClick={closeMenu}
                aria-current={isActive(href) ? "page" : undefined}
                className="mobile-nav-link"
              >
                {label}
              </Link>
            ))}
            <div className="px-6 pt-3 pb-1 flex items-center gap-4 border-t mt-1" style={{ borderColor: "var(--border)" }}>
              <a href={X_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 py-2 text-base" style={{ color: "var(--text2)" }}>
                <XLogoIcon size={12} /> @DraftGridiron
              </a>
              <a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 py-2 text-base" style={{ color: "var(--accent)" }}>
                <HeartIcon /> Support the site
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
