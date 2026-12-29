import { Suspense, useCallback, useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { LogOut, Menu, Moon, Search, Sun } from 'lucide-react';
import { useAuth, WELCOME_KEY } from '../../auth/AuthContext';
import { useLiveNotifications } from '../../hooks/useLiveNotifications';
import { initials, titleCase } from '../../lib/format';
import { useTheme } from '../../theme/ThemeContext';
import { LaunchSplash } from '../brand/LaunchSplash';
import { IconButton } from '../ui/Button';
import { Skeleton } from '../ui/DataState';
import { CommandPalette } from './CommandPalette';
import { NotificationBell } from './NotificationBell';
import { Sidebar } from './Sidebar';

export function AppShell() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [welcoming, setWelcoming] = useState(() => sessionStorage.getItem(WELCOME_KEY) === 'yes');
  const endWelcome = useCallback(() => setWelcoming(false), []);
  useEffect(() => sessionStorage.removeItem(WELCOME_KEY), []);
  useLiveNotifications();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearching(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  if (!user) return null;

  return (
    <div className="min-h-screen lg:pl-64 print:pl-0">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block print:hidden">
        <Sidebar />
      </aside>
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="animate-fade absolute inset-0 bg-black/50" onClick={() => setMenuOpen(false)} />
          <aside className="relative h-full w-64">
            <Sidebar onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      )}

      <header className="sticky top-0 z-20 flex print:hidden h-16 items-center gap-2 border-b border-line bg-bg/85 px-4 backdrop-blur sm:px-6">
        <IconButton label="Open menu" icon={Menu} className="lg:hidden" onClick={() => setMenuOpen(true)} />
        <button
          type="button"
          onClick={() => setSearching(true)}
          className="flex h-10 max-w-sm flex-1 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm text-muted hover:border-brand/50"
        >
          <Search className="size-4" />
          <span className="truncate">Search…</span>
          <kbd className="ml-auto hidden rounded-md border border-line px-1.5 text-[11px] font-semibold sm:block">Ctrl K</kbd>
        </button>
        <div className="ml-auto flex items-center gap-1">
          <IconButton label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}
            icon={theme === 'dark' ? Sun : Moon} onClick={toggle} />
          <NotificationBell />
          <Link to="/profile" className="ml-2 flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-2 hover:bg-surface-2">
            <span className="flex size-9 items-center justify-center rounded-full bg-brand text-xs font-bold text-on-brand">
              {initials(user.fullName)}
            </span>
            <span className="hidden leading-tight md:block">
              <span className="block text-sm font-bold">{user.fullName}</span>
              <span className="block text-[11px] text-muted">{titleCase(user.role)}</span>
            </span>
          </Link>
          <IconButton label="Sign out" icon={LogOut} onClick={() => void logout()} />
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-4 sm:p-6">
        <Suspense fallback={<Skeleton rows={8} />}>
          <Outlet />
        </Suspense>
      </main>
      {welcoming && <LaunchSplash name={user.fullName.split(' ')[0]} onDone={endWelcome} />}
      {searching && <CommandPalette onClose={() => setSearching(false)} />}
    </div>
  );
}
