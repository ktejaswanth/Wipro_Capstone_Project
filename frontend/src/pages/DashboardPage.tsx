import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownToLine, ArrowUpFromLine, BellRing, BookOpen, Boxes, IndianRupee, ScanBarcode, ShoppingCart } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { BarList } from '../components/charts/BarList';
import { Meter } from '../components/charts/Meter';
import { TrendChart } from '../components/charts/TrendChart';
import { WelcomeGuide } from '../components/dashboard/WelcomeGuide';
import { Badge } from '../components/ui/Badge';
import { Button, buttonClass } from '../components/ui/Button';
import { Card, CardHeader, PageHeader, StatCard } from '../components/ui/Card';
import { DataState, EmptyState } from '../components/ui/DataState';
import { api } from '../lib/api';
import { formatCompactMoney, formatNumber, timeAgo, titleCase } from '../lib/format';
import { useWarehouses } from '../lib/queries';
import type { Movement, Page, ReportSummary, StockAlert, TrendPoint, Valuation } from '../lib/types';

export default function DashboardPage() {
  const { user } = useAuth();
  const summary = useQuery({
    queryKey: ['reports', 'summary'],
    queryFn: () => api<ReportSummary>('/api/inventory/reports/summary'),
  });
  const trend = useQuery({
    queryKey: ['reports', 'trend', 30],
    queryFn: () => api<TrendPoint[]>('/api/inventory/reports/trend', { params: { days: 30 } }),
  });
  const valuation = useQuery({
    queryKey: ['reports', 'valuation'],
    queryFn: () => api<Valuation>('/api/inventory/reports/valuation'),
  });
  const alerts = useQuery({
    queryKey: ['alerts', 'active'],
    queryFn: () => api<StockAlert[]>('/api/inventory/alerts'),
  });
  const recent = useQuery({
    queryKey: ['movements', 'recent'],
    queryFn: () => api<Page<Movement>>('/api/inventory/movements', { params: { size: 7 } }),
  });
  const warehouses = useWarehouses();

  // The guide stays until this person hides it.
  const guideKey = `stockpilot.guide.hidden.${user?.id}`;
  const [guide, setGuide] = useState(() => localStorage.getItem(guideKey) !== 'yes');
  const showGuide = (show: boolean) => {
    localStorage.setItem(guideKey, show ? 'no' : 'yes');
    setGuide(show);
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const stats = summary.data;
  const show = (value: number | undefined, format = formatNumber) => (value === undefined ? '—' : format(value));

  return (
    <>
      <PageHeader title={`${greeting}, ${user?.fullName.split(' ')[0]}`}
        description="Here is what is happening across your warehouses."
        actions={(
          <>
            {!guide && <Button variant="ghost" icon={BookOpen} onClick={() => showGuide(true)}>How it works</Button>}
            <Link to="/scan" className={buttonClass('secondary')}><ScanBarcode className="size-4" /> Scan stock</Link>
            <Link to="/purchase-orders/new" className={buttonClass('primary')}><ShoppingCart className="size-4" /> New order</Link>
          </>
        )} />
      {guide && <WelcomeGuide units={stats?.totalUnits} onHide={() => showGuide(false)} />}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Stock value at cost" icon={IndianRupee} value={show(stats?.stockValue, formatCompactMoney)}
          hint={`${show(stats?.stockedProducts)} ${stats?.stockedProducts === 1 ? 'product' : 'products'} in stock`} />
        <StatCard label="Units on hand" icon={Boxes} tone="info" value={show(stats?.totalUnits)}
          hint={`${show(stats?.outOfStock)} ${stats?.outOfStock === 1 ? 'product' : 'products'} out of stock`} />
        <StatCard label="Active low stock alerts" icon={BellRing} tone={stats?.openAlerts ? 'warn' : 'good'}
          value={show(stats?.openAlerts)} hint="Raised at the reorder level" />
        <StatCard label="Shipped in the last 30 days" icon={ArrowUpFromLine} tone="good"
          value={show(stats?.unitsOutLast30Days)} hint={`${show(stats?.unitsInLast30Days)} units received`} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Stock movement" subtitle="Units per day over the last 30 days" />
          <DataState query={trend}>{(data) => <TrendChart data={data} />}</DataState>
        </Card>
        <Card>
          <CardHeader title="Warehouse capacity" />
          <DataState query={warehouses} isEmpty={(list) => list.length === 0}
            empty={<EmptyState title="No warehouses yet" />}>
            {(list) => (
              <div className="space-y-4 p-5">
                {list.map((warehouse) => (
                  <Meter key={warehouse.id} label={warehouse.name} capacity={warehouse.capacity}
                    used={valuation.data?.byWarehouse.find((row) => row.warehouseId === warehouse.id)?.units ?? 0} />
                ))}
              </div>
            )}
          </DataState>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Value by category" />
          <DataState query={valuation} isEmpty={(data) => data.byCategory.length === 0}>
            {(data) => (
              <BarList format={formatCompactMoney}
                items={data.byCategory.map((row) => ({ label: row.category, value: row.value }))} />
            )}
          </DataState>
        </Card>
        <Card>
          <CardHeader title="Needs restocking" />
          <DataState query={alerts} isEmpty={(list) => list.length === 0}
            empty={<EmptyState title="Stock levels are healthy" />}>
            {(list) => (
              <ul className="p-3">
                {list.slice(0, 6).map((alert) => (
                  <li key={alert.id} className="flex items-center justify-between gap-3 rounded-xl px-2 py-2">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{alert.productName}</span>
                      <span className="block text-xs text-muted">{alert.sku} · reorder at {alert.reorderLevel}</span>
                    </span>
                    <Badge tone={alert.currentQuantity === 0 ? 'bad' : 'warn'}>{alert.currentQuantity} left</Badge>
                  </li>
                ))}
              </ul>
            )}
          </DataState>
        </Card>
        <Card>
          <CardHeader title="Recent activity" />
          <DataState query={recent} isEmpty={(page) => page.content.length === 0}
            empty={<EmptyState title="No stock movements yet" />}>
            {(page) => (
              <ul className="p-3">
                {page.content.map((movement) => (
                  <li key={movement.id} className="flex items-center gap-3 px-2 py-2">
                    <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${
                      movement.quantity > 0 ? 'bg-good-soft text-good' : 'bg-info-soft text-info'}`}>
                      {movement.quantity > 0
                        ? <ArrowDownToLine className="size-4" />
                        : <ArrowUpFromLine className="size-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{movement.productName}</span>
                      <span className="block text-xs text-muted">
                        {titleCase(movement.type)} · {timeAgo(movement.createdAt)}
                      </span>
                    </span>
                    <span className="text-sm font-bold tabular-nums">
                      {movement.quantity > 0 && '+'}{movement.quantity}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </DataState>
        </Card>
      </div>
    </>
  );
}
