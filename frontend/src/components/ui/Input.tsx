import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
import { Search } from 'lucide-react';
import { cn } from '../../lib/cn';

export const controlClass =
  'h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink transition placeholder:text-muted/70 focus:border-brand focus:outline-none focus:ring-3 focus:ring-brand/15 aria-invalid:border-bad';

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(controlClass, 'w-auto! pr-8', className)} {...props}>
      {children}
    </select>
  );
}

export function SearchInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={cn('relative min-w-56 flex-1 sm:max-w-xs', className)}>
      <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted" />
      <input type="search" aria-label={props.placeholder} className={cn(controlClass, 'pl-9')} {...props} />
    </div>
  );
}

export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2 border-b border-line p-4">{children}</div>;
}
