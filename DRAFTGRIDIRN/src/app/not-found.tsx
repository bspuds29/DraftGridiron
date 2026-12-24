import Link from "next/link";

const LINKS = [
  { href: "/", label: "Big Board" },
  { href: "/players", label: "Prospects" },
  { href: "/mock", label: "Mock Draft" },
];

export default function NotFound() {
  return (
    <div className="flex flex-col items-center px-6 py-24 text-center">
      <p className="text-7xl md:text-9xl font-black" style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--accent)" }}>
        404
      </p>
      <h1 className="mt-6 text-2xl md:text-3xl font-black" style={{ fontFamily: "var(--font-orbitron, monospace)" }}>
        Page not found
      </h1>
      <p className="mt-3 max-w-sm text-[19px] leading-snug" style={{ color: "var(--text2)" }}>
        Looks like this one went undrafted. The page doesn&apos;t exist or has moved.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {LINKS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className="rounded px-5 py-3 text-lg leading-tight font-semibold transition-colors hover:text-accent"
            style={{ background: "var(--panel)", border: "1px solid var(--border)" }}
          >
            {label}
          </Link>
        ))}
      </div>
    </div>
  );
}
