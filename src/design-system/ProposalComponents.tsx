import { Card } from "./Primitives";

export function PriceCard({
  label,
  amount,
  highlighted,
}: {
  label: string;
  amount: string;
  highlighted?: boolean;
}) {
  return (
    <Card
      className={`p-4 text-center ${highlighted ? "border-[var(--accent)] bg-[var(--accent)]/[0.06]" : ""}`}
    >
      <div className="mono text-[10.5px] uppercase tracking-wider text-[var(--text-faint)] mb-1.5">{label}</div>
      <div className={`text-[22px] font-semibold ${highlighted ? "text-[var(--accent-soft)]" : "text-[var(--text)]"}`}>
        {amount}
      </div>
    </Card>
  );
}

export function RiskList({ risks }: { risks: string[] }) {
  if (!risks.length) return null;
  return (
    <ul className="space-y-1.5">
      {risks.map((r, i) => (
        <li key={i} className="flex items-start gap-2 text-[13px] text-[var(--warning)]">
          <span className="mt-[1px]">⚠</span>
          <span className="text-[var(--text-dim)]">{r}</span>
        </li>
      ))}
    </ul>
  );
}

export function InfoList({ items, empty }: { items: string[]; empty?: string }) {
  if (!items.length) {
    return empty ? <p className="text-[13px] text-[var(--text-faint)] italic">{empty}</p> : null;
  }
  return (
    <ul className="space-y-1.5">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2 text-[13px] text-[var(--text-dim)]">
          <span className="text-[var(--accent-soft)] mt-[1px]">•</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
