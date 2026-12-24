export type Fact = [value: string, label: string];

/** Big numbers with a word or two under each. */
export default function Facts({ items, className }: { items: Fact[]; className: string }) {
  return (
    <dl className={className}>
      {items.map(([value, label]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}
