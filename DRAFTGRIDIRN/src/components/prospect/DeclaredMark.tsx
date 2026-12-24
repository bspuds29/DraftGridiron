/** A check and "Declared", after the small text under a player's name. */
export default function DeclaredMark() {
  return (
    <span className="ml-2 inline-flex items-center gap-1 whitespace-nowrap font-semibold" style={{ color: "var(--accent3)" }}>
      <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M1.5 6.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
      Declared
    </span>
  );
}
