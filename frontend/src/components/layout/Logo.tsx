export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <img src="/favicon.svg" alt="" className="size-9" />
      <span className="text-lg font-extrabold tracking-tight">StockPilot</span>
    </span>
  );
}
