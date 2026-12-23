import { AlertTriangle } from 'lucide-react';
import { cn } from '../../lib/cn';
import { formatNumber } from '../../lib/format';

/** How full something is. Near capacity is flagged with an icon as well as colour. */
export function Meter({ label, used, capacity }: { label: string; used: number; capacity: number }) {
  const share = capacity ? Math.min(used / capacity, 1) : 0;
  const nearlyFull = share >= 0.85;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-3 text-xs">
        <span className="truncate font-semibold">{label}</span>
        <span className="flex items-center gap-1 whitespace-nowrap tabular-nums text-muted">
          {nearlyFull && <AlertTriangle className="size-3 text-bad" aria-label="Nearly full" />}
          {formatNumber(used)} / {formatNumber(capacity)} · {Math.round(share * 100)}%
        </span>
      </div>
      <div className="h-2 rounded-full bg-surface-2" role="meter" aria-label={label} aria-valuenow={used}
        aria-valuemin={0} aria-valuemax={capacity}>
        <div className={cn('h-2 rounded-full', nearlyFull ? 'bg-bad' : 'bg-(--series-1)')}
          style={{ width: `${share * 100}%` }} />
      </div>
    </div>
  );
}
