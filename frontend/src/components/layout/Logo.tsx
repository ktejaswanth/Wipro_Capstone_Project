import { cn } from '../../lib/cn';
import { LogoMark } from '../brand/LogoMark';

export function Logo({ className, animated }: { className?: string; animated?: boolean }) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <LogoMark animated={animated} />
      <span className="text-lg font-extrabold tracking-tight">
        Stock<span className="text-[#f2a93b]">Pilot</span>
      </span>
    </span>
  );
}
