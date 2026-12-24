"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useEscapeKey } from "@/hooks/useEscapeKey";

interface Props {
  items: { href: string; label: string }[];
  isActive: (href: string) => boolean;
}

/** The pages that do not fit in the header, behind one button. */
export default function MoreMenu({ items, isActive }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEscapeKey(open, () => { setOpen(false); button.current?.focus(); });

  useEffect(() => {
    if (!open) return;
    const closeOutside = (e: Event) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", closeOutside);
    // Tabbing past the last page.
    document.addEventListener("focusin", closeOutside);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="more-menu"
        data-active={items.some(({ href }) => isActive(href))}
        onClick={() => setOpen(!open)}
        className="nav-link flex items-center gap-1.5"
      >
        More
        <svg width="11" height="7" viewBox="0 0 11 7" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className={open ? "rotate-180" : ""}>
          <path d="M1 1l4.5 4.5L10 1" />
        </svg>
      </button>
      {open && (
        <div id="more-menu" className="more-menu">
          {items.map(({ href, label }) => (
            <Link key={href} href={href} aria-current={isActive(href) ? "page" : undefined} onClick={() => setOpen(false)}>
              {label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
