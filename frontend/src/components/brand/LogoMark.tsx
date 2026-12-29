import { cn } from '../../lib/cn';

/** The StockPilot mark: a crate with an amber lid and a tick for stock that is accounted for. */
export function LogoMark({ animated, className }: { animated?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={cn('size-9 shrink-0', animated && 'logo-animate', className)}>
      <rect width="48" height="48" rx="13" fill="#1f6b4a" />
      <path className="logo-left" d="M11 18.5 23 25.4V39L11 32.1z" fill="#e8f3ea" />
      <path className="logo-right" d="M25 25.4 37 18.5v13.6L25 39z" fill="#9fd3b4" />
      <path className="logo-lid" d="M24 8.5 37 16 24 23.5 11 16z" fill="#f2a93b" />
      <path className="logo-tick" d="m27.5 31 3 2 4.5-7.5" fill="none" stroke="#14432f" strokeWidth="2.6"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
