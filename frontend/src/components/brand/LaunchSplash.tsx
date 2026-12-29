import { useEffect } from 'react';
import { LogoMark } from './LogoMark';

const DURATION = 2100;

/** Shown once, straight after signing in, while the dashboard loads underneath. */
export function LaunchSplash({ name, onDone }: { name: string; onDone: () => void }) {
  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(onDone, still ? 0 : DURATION);
    return () => window.clearTimeout(timer);
  }, [onDone]);

  return (
    <button type="button" onClick={onDone} aria-label="Skip the welcome animation"
      className="animate-fade fixed inset-0 z-60 flex flex-col items-center justify-center bg-[#14231b] text-white print:hidden">
      <LogoMark animated className="size-28 drop-shadow-2xl" />
      <span className="animate-rise mt-6 text-2xl font-extrabold tracking-tight [animation-delay:0.6s]">
        Stock<span className="text-[#f2a93b]">Pilot</span>
      </span>
      <span className="animate-rise mt-1 text-sm text-white/70 [animation-delay:0.8s]">
        Welcome, {name}. Opening your warehouses…
      </span>
      <span className="mt-6 h-1 w-48 overflow-hidden rounded-full bg-white/10">
        <span className="block h-full origin-left rounded-full bg-[#f2a93b]"
          style={{ animation: `grow ${DURATION}ms ease-in-out both` }} />
      </span>
    </button>
  );
}
