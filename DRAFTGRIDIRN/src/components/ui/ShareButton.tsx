"use client";

import { useState } from "react";

/** Shares the page, or `text` when there is one. */
export default function ShareButton({ title, text, className }: { title: string; text?: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) return await navigator.share(text ? { text } : { title, url });
      await navigator.clipboard.writeText(text ?? url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* closed the share sheet, or the clipboard is blocked */ }
  }

  return <button type="button" onClick={share} className={className}><span aria-live="polite">{copied ? (text ? "Copied" : "Link copied") : "Share"}</span></button>;
}
