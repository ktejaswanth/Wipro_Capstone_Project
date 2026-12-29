import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Moon, Sun } from 'lucide-react';
import { LogoMark } from '../components/brand/LogoMark';
import { WarehouseScene } from '../components/brand/WarehouseScene';
import { Logo } from '../components/layout/Logo';
import { IconButton } from '../components/ui/Button';
import { useTheme } from '../theme/ThemeContext';

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  const { theme, toggle } = useTheme();
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <div className="hidden flex-col justify-between gap-6 bg-linear-to-br from-[#14231b] to-[#1f6b4a] p-10 text-white lg:flex">
        <Link to="/" aria-label="StockPilot home" className="self-start"><Logo /></Link>
        <WarehouseScene className="min-h-72 flex-1" />
        <div className="max-w-md">
          <h2 className="font-display text-4xl font-bold leading-tight">Know what you have, and where it is.</h2>
          <p className="mt-3 text-sm leading-6 text-white/75">
            Live stock across every warehouse, alerts before a shelf runs empty, and purchase orders from draft to
            delivery.
          </p>
        </div>
      </div>
      <div className="bg-contour relative flex items-center justify-center p-6">
        <Link to="/" className="absolute left-4 top-4 flex items-center gap-1 text-xs font-bold text-muted hover:text-brand">
          <ArrowLeft className="size-3.5" /> Home
        </Link>
        <IconButton label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'} icon={theme === 'dark' ? Sun : Moon}
          onClick={toggle} className="absolute right-3 top-3" />
        <div className="animate-rise w-full max-w-sm py-10">
          <LogoMark animated className="mx-auto size-20" />
          <h1 className="font-display mt-4 text-center text-3xl font-bold">{title}</h1>
          <p className="mb-6 mt-1 text-center text-sm text-muted">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
