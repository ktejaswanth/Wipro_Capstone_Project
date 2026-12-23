import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { api } from '../../lib/api';
import { cn } from '../../lib/cn';
import { timeAgo } from '../../lib/format';
import type { Notification } from '../../lib/types';
import { Button, IconButton } from '../ui/Button';
import { DataState, EmptyState } from '../ui/DataState';

const dots: Record<Notification['severity'], string> = {
  INFO: 'bg-info',
  SUCCESS: 'bg-good',
  WARNING: 'bg-[#fbb315]',
  CRITICAL: 'bg-bad',
};

export function useNotifications() {
  return useQuery({
    queryKey: ['notifications'],
    queryFn: () => api<Notification[]>('/api/notifications'),
    refetchInterval: 45_000,
  });
}

export function useNotificationActions() {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['notifications'] });
  const markRead = useMutation({
    mutationFn: (id: number) => api(`/api/notifications/${id}/read`, { method: 'PATCH' }),
    onSuccess: refresh,
  });
  const markAll = useMutation({
    mutationFn: () => api('/api/notifications/read-all', { method: 'POST' }),
    onSuccess: refresh,
  });
  return { markRead, markAll };
}

export function NotificationList({ items, onOpen }: { items: Notification[]; onOpen: (item: Notification) => void }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item.id} className="border-b border-line/70 last:border-0">
          <button
            type="button"
            onClick={() => onOpen(item)}
            className={cn('flex w-full gap-3 px-4 py-3 text-left hover:bg-surface-2', !item.read && 'bg-brand-soft/50')}
          >
            <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', dots[item.severity])} />
            <span className="min-w-0">
              <span className="block text-sm font-bold">{item.title}</span>
              <span className="block text-xs text-muted">{item.message}</span>
              <span className="mt-1 block text-[11px] text-muted">{timeAgo(item.createdAt)}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const query = useNotifications();
  const { markRead, markAll } = useNotificationActions();
  const unread = query.data?.filter((item) => !item.read).length ?? 0;

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !box.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  const openItem = (item: Notification) => {
    if (!item.read) markRead.mutate(item.id);
    setOpen(false);
    if (item.link) navigate(item.link);
  };

  return (
    <div className="relative" ref={box}>
      <IconButton label={`Notifications, ${unread} unread`} icon={Bell} onClick={() => setOpen((value) => !value)} />
      {unread > 0 && (
        <span className="pointer-events-none absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-[#dc3c3d] px-1 text-center text-[10px] font-bold text-white">
          {unread > 9 ? '9+' : unread}
        </span>
      )}
      {open && (
        <div className="animate-rise absolute right-0 top-11 z-40 w-[min(22rem,90vw)] overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <p className="text-sm font-bold">Notifications</p>
            <Button variant="ghost" size="sm" icon={CheckCheck} disabled={!unread} onClick={() => markAll.mutate()}>
              Mark all read
            </Button>
          </div>
          <div className="max-h-96 overflow-y-auto">
            <DataState query={query} rows={3} isEmpty={(items) => items.length === 0}
              empty={<EmptyState title="You are all caught up" />}>
              {(items) => <NotificationList items={items.slice(0, 15)} onOpen={openItem} />}
            </DataState>
          </div>
          <Link to="/notifications" onClick={() => setOpen(false)}
            className="block border-t border-line py-2.5 text-center text-xs font-bold text-brand hover:bg-surface-2">
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
