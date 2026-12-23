import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BellOff, CheckCheck } from 'lucide-react';
import { NotificationList, useNotificationActions, useNotifications } from '../components/layout/NotificationBell';
import { Button } from '../components/ui/Button';
import { Card, PageHeader } from '../components/ui/Card';
import { DataState, EmptyState } from '../components/ui/DataState';
import { Select, Toolbar } from '../components/ui/Input';
import type { Notification } from '../lib/types';

export default function NotificationsPage() {
  const navigate = useNavigate();
  const query = useNotifications();
  const { markRead, markAll } = useNotificationActions();
  const [show, setShow] = useState<'all' | 'unread'>('all');
  const [severity, setSeverity] = useState<Notification['severity'] | ''>('');
  const unread = query.data?.filter((item) => !item.read).length ?? 0;

  const matches = (item: Notification) =>
    (show === 'all' || !item.read) && (!severity || item.severity === severity);

  const open = (item: Notification) => {
    if (!item.read) markRead.mutate(item.id);
    if (item.link) navigate(item.link);
  };

  return (
    <>
      <PageHeader title="Notifications" description={unread ? `${unread} unread` : 'You are all caught up.'}
        actions={
          <Button variant="secondary" icon={CheckCheck} disabled={!unread} loading={markAll.isPending}
            onClick={() => markAll.mutate()}>
            Mark all read
          </Button>
        } />
      <Card className="overflow-hidden">
        <Toolbar>
          <Select aria-label="Show" value={show} onChange={(e) => setShow(e.target.value as 'all' | 'unread')}>
            <option value="all">All</option>
            <option value="unread">Unread only</option>
          </Select>
          <Select aria-label="Severity" value={severity}
            onChange={(e) => setSeverity(e.target.value as Notification['severity'] | '')}>
            <option value="">Every severity</option>
            <option value="CRITICAL">Critical</option>
            <option value="WARNING">Warning</option>
            <option value="SUCCESS">Success</option>
            <option value="INFO">Info</option>
          </Select>
        </Toolbar>
        <DataState query={query} isEmpty={(items) => !items.some(matches)}
          empty={<EmptyState icon={BellOff} title="Nothing to show" />}>
          {(items) => <NotificationList items={items.filter(matches)} onOpen={open} />}
        </DataState>
      </Card>
    </>
  );
}
