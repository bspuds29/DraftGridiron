import Link from "next/link";

export default function NotFound() {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-6"
      style={{ fontFamily: "var(--font-barlow, sans-serif)", background: "var(--bg)" }}
    >
      {/* Glitch number */}
      <div className="relative mb-6 select-none">
        <div
          className="text-[120px] md:text-[180px] font-black leading-none tracking-tighter"
          style={{
            fontFamily: "var(--font-orbitron, monospace)",
            color: "transparent",
            WebkitTextStroke: "2px rgba(0,229,255,0.15)",
          }}
        >
          404
        </div>
        <div
          className="absolute inset-0 text-[120px] md:text-[180px] font-black leading-none tracking-tighter"
          style={{
            fontFamily: "var(--font-orbitron, monospace)",
            color: "rgba(0,229,255,0.06)",
            transform: "translate(3px, 3px)",
          }}
        >
          404
        </div>
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ fontFamily: "var(--font-orbitron, monospace)" }}
        >
          <span
            className="text-[120px] md:text-[180px] font-black leading-none tracking-tighter"
            style={{
              background: "linear-gradient(135deg, #00e5ff 0%, #00c882 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            404
          </span>
        </div>
      </div>

      {/* Label */}
      <div
        className="text-[10px] uppercase tracking-widest mb-3"
        style={{ color: "var(--accent)", letterSpacing: "0.2em" }}
      >
        Draft Gridiron · Error
      </div>

      {/* Headline */}
      <h1
        className="text-2xl md:text-3xl font-black tracking-tight text-center mb-3"
        style={{ fontFamily: "var(--font-orbitron, monospace)", color: "var(--text)" }}
      >
        Prospect <span style={{ color: "var(--accent2)" }}>Not Found</span>
      </h1>

      {/* Subtext */}
      <p
        className="text-sm text-center max-w-sm mb-8"
        style={{ color: "var(--text3)", lineHeight: 1.7 }}
      >
        Looks like this prospect went undrafted. The page you&apos;re looking for doesn&apos;t exist or was moved.
      </p>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Link
          href="/"
          className="px-5 py-2.5 rounded-lg text-sm font-semibold uppercase tracking-wider transition-all hover:opacity-90 text-center"
          style={{
            background: "rgba(0,229,255,0.12)",
            border: "1px solid rgba(0,229,255,0.3)",
            color: "var(--accent)",
            letterSpacing: "0.08em",
          }}
        >
          ← Big Board
        </Link>
        <Link
          href="/players"
          className="px-5 py-2.5 rounded-lg text-sm font-semibold uppercase tracking-wider transition-all hover:opacity-90 text-center"
          style={{
            background: "rgba(255,255,255,0.04)",
            border: "1px solid var(--border)",
            color: "var(--text2)",
            letterSpacing: "0.08em",
          }}
        >
          Prospect Database
        </Link>
        <Link
          href="/mock"
          className="px-5 py-2.5 rounded-lg text-sm font-semibold uppercase tracking-wider transition-all hover:opacity-90 text-center"
          style={{
            background: "rgba(255,255,255,0.04)",
            border: "1px solid var(--border)",
            color: "var(--text2)",
            letterSpacing: "0.08em",
          }}
        >
          Mock Draft
        </Link>
      </div>

      {/* Bottom decoration */}
      <div className="mt-16 flex items-center gap-3">
        <div className="h-px w-16" style={{ background: "var(--border)" }} />
        <span
          className="text-[10px] uppercase tracking-widest"
          style={{ color: "var(--text3)", letterSpacing: "0.15em" }}
        >
          Draft Gridiron
        </span>
        <div className="h-px w-16" style={{ background: "var(--border)" }} />
      </div>
    </div>
  );
}
