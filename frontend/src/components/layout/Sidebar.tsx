import { Link, NavLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../auth/AuthContext';
import { api } from '../../lib/api';
import { cn } from '../../lib/cn';
import type { StockAlert } from '../../lib/types';
import { Logo } from './Logo';
import { navigation } from './nav';

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { hasRole } = useAuth();
  const alerts = useQuery({
    queryKey: ['alerts', 'active'],
    queryFn: () => api<StockAlert[]>('/api/inventory/alerts'),
    refetchInterval: 60_000,
  });

  return (
    <div className="flex h-full flex-col bg-side text-white">
      <Link to="/" aria-label="StockPilot home" onClick={onNavigate}><Logo className="px-5 py-5" /></Link>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-6 [scrollbar-color:rgb(255_255_255/0.15)_transparent] [scrollbar-width:thin]" aria-label="Main">
        {navigation
          .map((group) => ({ ...group, items: group.items.filter((item) => !item.roles || hasRole(...item.roles)) }))
          .filter((group) => group.items.length > 0)
          .map((group) => (
          <div key={group.heading}>
            <p className="px-3 pb-1.5 text-[11px] font-bold text-white/35">{group.heading}</p>
            {group.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn('mb-0.5 flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition',
                      isActive ? 'bg-[#2a7d58] text-white' : 'text-white/65 hover:bg-white/7 hover:text-white')
                  }
                >
                  <Icon className="size-4" />
                  {label}
                  {to === '/alerts' && !!alerts.data?.length && (
                    <span className="ml-auto rounded-full bg-[#fbb315] px-1.5 text-[11px] font-bold text-black">
                      {alerts.data.length}
                    </span>
                  )}
                </NavLink>
              ))}
          </div>
          ))}
      </nav>
    </div>
  );
}
