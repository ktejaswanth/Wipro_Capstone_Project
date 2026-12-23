import type { ReactNode } from 'react';
import { BellRing, Boxes, ClipboardCheck, Warehouse } from 'lucide-react';
import { Logo } from '../components/layout/Logo';

const highlights = [
  { icon: Boxes, text: 'Live stock across every warehouse' },
  { icon: BellRing, text: 'Low stock alerts the moment a shelf runs thin' },
  { icon: ClipboardCheck, text: 'Purchase orders with approvals and receiving' },
  { icon: Warehouse, text: 'Capacity, valuation and ABC reports' },
];

/** Rows of shelving drawn in CSS boxes; the filled ones stand for stocked bins. */
function Shelves() {
  const filled = [1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 0, 1, 1];
  return (
    <div aria-hidden className="grid grid-cols-8 gap-2">
      {filled.map((full, index) => (
        <span
          key={index}
          className={`animate-rise h-9 rounded-md border-b-4 border-white/30 ${full ? 'bg-white/20' : 'bg-white/5'}`}
          style={{ animationDelay: `${index * 30}ms` }}
        />
      ))}
    </div>
  );
}

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <div className="hidden flex-col justify-between bg-linear-to-br from-[#10121c] via-[#232066] to-[#4f46e5] p-12 text-white lg:flex">
        <Logo />
        <div className="max-w-md">
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight">Know what you have, and where it is.</h2>
          <ul className="mt-8 space-y-4">
            {highlights.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-white/85">
                <span className="flex size-9 items-center justify-center rounded-xl bg-white/12">
                  <Icon className="size-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <Shelves />
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="animate-rise w-full max-w-sm">
          <Logo className="mb-8 lg:hidden" />
          <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
          <p className="mb-6 mt-1 text-sm text-muted">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
