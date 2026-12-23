/** Ranked horizontal bars with the value written beside each, in one hue. */
export function BarList({ items, format }: {
  items: { label: string; value: number; note?: string }[];
  format: (value: number) => string;
}) {
  const max = Math.max(...items.map((item) => item.value), 1);
  return (
    <ul className="space-y-3 p-5">
      {items.map((item) => (
        <li key={item.label} title={`${item.label}: ${format(item.value)}`} className="group">
          <div className="mb-1 flex justify-between gap-3 text-xs">
            <span className="truncate font-semibold">{item.label}</span>
            <span className="whitespace-nowrap tabular-nums text-muted">
              {item.note && <span className="mr-2">{item.note}</span>}
              <span className="font-bold text-ink">{format(item.value)}</span>
            </span>
          </div>
          <div className="h-2 rounded-full bg-surface-2">
            <div className="h-2 rounded-full bg-(--series-1) transition-all group-hover:brightness-110"
              style={{ width: `${Math.max((item.value / max) * 100, 1)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
