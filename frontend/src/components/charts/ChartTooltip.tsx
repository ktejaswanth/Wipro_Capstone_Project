interface Entry {
  name?: string | number;
  value?: unknown;
  color?: string;
}

export function ChartTooltip({ active, payload, label, format }: {
  active?: boolean;
  payload?: readonly Entry[];
  label?: unknown;
  format: (value: number) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 text-xs shadow-card">
      <p className="mb-1 font-bold">{String(label)}</p>
      {payload.map((entry) => (
        <p key={String(entry.name)} className="flex items-center gap-2 text-muted">
          <span className="size-2 rounded-full" style={{ background: entry.color }} />
          {entry.name}
          <span className="ml-auto pl-4 font-bold text-ink tabular-nums">{format(Number(entry.value))}</span>
        </p>
      ))}
    </div>
  );
}
