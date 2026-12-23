import type { ReactNode } from 'react';
import { AlertTriangle, Inbox, type LucideIcon } from 'lucide-react';
import { Button } from './Button';

export function Skeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3 p-5" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="h-9 animate-pulse rounded-lg bg-surface-2" />
      ))}
    </div>
  );
}

export function EmptyState({ title, hint, icon: Icon = Inbox, action }: {
  title: string;
  hint?: string;
  icon?: LucideIcon;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-surface-2 text-muted">
        <Icon className="size-5" />
      </span>
      <p className="mt-3 text-sm font-bold">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-xs text-muted">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Shows loading, error and empty states so pages only handle the happy path. */
export function DataState<T>({ query, isEmpty, empty, children, rows }: {
  query: { data: T | undefined; error: Error | null; isPending: boolean; refetch: () => unknown };
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
  children: (data: T) => ReactNode;
  rows?: number;
}) {
  if (query.data === undefined) {
    if (query.isPending) return <Skeleton rows={rows} />;
    return (
      <EmptyState
        icon={AlertTriangle}
        title="Could not load this"
        hint={query.error?.message}
        action={<Button variant="secondary" size="sm" onClick={() => query.refetch()}>Try again</Button>}
      />
    );
  }
  if (isEmpty?.(query.data)) return <>{empty ?? <EmptyState title="Nothing here yet" />}</>;
  return <>{children(query.data)}</>;
}
