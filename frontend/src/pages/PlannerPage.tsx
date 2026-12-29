import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarClock, Download, ShoppingCart } from 'lucide-react';
import { Badge, type Tone } from '../components/ui/Badge';
import { Button, buttonClass } from '../components/ui/Button';
import { Card, PageHeader } from '../components/ui/Card';
import { DataState, EmptyState } from '../components/ui/DataState';
import { SearchInput, Select, Toolbar } from '../components/ui/Input';
import { Table } from '../components/ui/Table';
import { api } from '../lib/api';
import { cn } from '../lib/cn';
import { downloadCsv } from '../lib/csv';
import { DEFAULT_LEAD_DAYS, plan, type ForecastRow, type Plan, type Risk } from '../lib/forecast';
import { formatCompactMoney, formatNumber } from '../lib/format';
import { useSuppliers } from '../lib/queries';

const risks: { value: Risk; label: string; hint: string; tone: Tone }[] = [
  { value: 'critical', label: 'Order now', hint: 'Runs out before a delivery can arrive', tone: 'bad' },
  { value: 'soon', label: 'Order soon', hint: 'At the reorder level, or due within 14 days', tone: 'warn' },
  { value: 'healthy', label: 'Comfortable', hint: 'No action needed yet', tone: 'good' },
  { value: 'idle', label: 'Not moving', hint: 'Nothing dispatched in this period', tone: 'neutral' },
];

const dateIn = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

interface Planned extends ForecastRow, Plan {
  supplierName: string;
  leadDays: number;
}

export default function PlannerPage() {
  const [days, setDays] = useState(30);
  const [demand, setDemand] = useState(100);
  const [risk, setRisk] = useState<Risk | ''>('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const suppliers = useSuppliers();
  const forecast = useQuery({
    queryKey: ['reports', 'forecast', days],
    queryFn: () => api<ForecastRow[]>('/api/inventory/reports/forecast', { params: { days } }),
  });

  const rows: Planned[] = (forecast.data ?? [])
    .map((row) => {
      const supplier = suppliers.data?.find((s) => s.id === row.supplierId);
      const leadDays = supplier?.leadTimeDays ?? DEFAULT_LEAD_DAYS;
      return { ...row, ...plan(row, leadDays, demand / 100), leadDays, supplierName: supplier?.name ?? 'No supplier' };
    })
    .sort((a, b) => (a.daysOfCover ?? Infinity) - (b.daysOfCover ?? Infinity));

  const term = search.trim().toLowerCase();
  const visible = rows.filter((row) =>
    (!risk || row.risk === risk) && (!term || `${row.productName} ${row.sku} ${row.supplierName}`.toLowerCase().includes(term)));

  // One purchase order goes to one supplier, so selections are grouped.
  const chosen = rows.filter((row) => selected.has(row.productId) && row.suggestedQuantity > 0);
  const orders = [...new Set(chosen.map((row) => row.supplierId))].map((supplierId) => {
    const lines = chosen.filter((row) => row.supplierId === supplierId);
    return {
      supplierId,
      name: lines[0].supplierName,
      value: lines.reduce((sum, row) => sum + row.suggestedQuantity * (row.costPrice ?? 0), 0),
      to: `/purchase-orders/new?${supplierId ? `supplier=${supplierId}&` : ''}lines=${
        lines.map((row) => `${row.productId}:${row.suggestedQuantity}`).join(',')}`,
      count: lines.length,
    };
  });

  const toggle = (id: number) =>
    setSelected((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const exportPlan = () =>
    downloadCsv('reorder-plan.csv',
      ['SKU', 'Product', 'Supplier', 'On hand', 'Used per day', 'Days of cover', 'Order in days', 'Suggested order'],
      visible.map((r) => [r.sku, r.productName, r.supplierName, r.onHand,
        Math.round(r.dailyUsage * demand) / 100, r.daysOfCover, r.orderInDays, r.suggestedQuantity]));

  return (
    <>
      <PageHeader title="Reorder planner"
        description="How long each product will last at the current rate of use, and when to order it."
        actions={<Button variant="secondary" icon={Download} onClick={exportPlan} disabled={!visible.length}>Export CSV</Button>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {risks.map((item) => {
          const count = rows.filter((row) => row.risk === item.value).length;
          return (
            <button key={item.value} type="button" aria-pressed={risk === item.value}
              onClick={() => setRisk((current) => (current === item.value ? '' : item.value))}
              className={cn('rounded-2xl border bg-surface p-4 text-left shadow-card transition hover:-translate-y-0.5',
                risk === item.value ? 'border-brand ring-2 ring-brand/30' : 'border-line')}>
              <Badge tone={item.tone}>{item.label}</Badge>
              <p className="mt-2 text-2xl font-extrabold">{forecast.data ? count : '—'}</p>
              <p className="text-xs text-muted">{item.hint}</p>
            </button>
          );
        })}
      </div>

      <Card className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
        <label className="flex flex-1 flex-wrap items-center gap-3 text-xs font-semibold">
          What if demand changes?
          <input type="range" min={50} max={200} step={10} value={demand} onChange={(e) => setDemand(Number(e.target.value))}
            className="min-w-40 flex-1 accent-(--brand)" aria-valuetext={`${demand}% of recent demand`} />
          <span className="w-28 tabular-nums">
            {demand === 100 ? 'As it is now' : `${demand > 100 ? '+' : ''}${demand - 100}% demand`}
          </span>
          {demand !== 100 && <Button variant="ghost" size="sm" onClick={() => setDemand(100)}>Reset</Button>}
        </label>
      </Card>

      {orders.length > 0 && (
        <Card className="mt-4 flex flex-wrap items-center gap-3 border-brand/40 p-4">
          <p className="mr-auto text-sm font-bold">{chosen.length} selected</p>
          {orders.map((order) => (
            <Link key={order.supplierId ?? 'none'} to={order.to} className={buttonClass('primary', 'sm')}>
              <ShoppingCart className="size-3.5" />
              Order {order.count} {order.supplierId ? `from ${order.name}` : 'with no supplier set'} ({formatCompactMoney(order.value)})
            </Link>
          ))}
          <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())}>Clear</Button>
        </Card>
      )}

      <Card className="mt-4">
        <Toolbar>
          <SearchInput placeholder="Search product or supplier" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select aria-label="Period to learn from" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value={14}>Based on the last 14 days</option>
            <option value={30}>Based on the last 30 days</option>
            <option value={90}>Based on the last 90 days</option>
          </Select>
        </Toolbar>
        <DataState query={forecast} isEmpty={() => visible.length === 0}
          empty={<EmptyState icon={CalendarClock} title="Nothing to plan here" hint="Try another filter, or record some stock movements." />}>
          {() => (
            <Table
              rows={visible}
              rowKey={(row) => row.productId}
              columns={[
                {
                  header: <span className="sr-only">Select</span>,
                  cell: (row) => (
                    <input type="checkbox" className="size-4 accent-(--brand)" aria-label={`Select ${row.productName}`}
                      disabled={row.suggestedQuantity === 0} checked={selected.has(row.productId) && row.suggestedQuantity > 0}
                      onChange={() => toggle(row.productId)} />
                  ),
                },
                {
                  header: 'Product',
                  cell: (row) => (
                    <>
                      <span className="block font-semibold">{row.productName}</span>
                      <span className="block text-xs text-muted">{row.sku} · {row.supplierName}, {row.leadDays} day lead</span>
                    </>
                  ),
                },
                { header: 'On hand', align: 'right', cell: (row) => formatNumber(row.onHand) },
                {
                  header: 'Used per day', align: 'right', className: 'hidden md:table-cell',
                  cell: (row) => formatNumber(Math.round(row.dailyUsage * demand) / 100),
                },
                {
                  header: 'Will last',
                  cell: (row) => (row.daysOfCover === null ? <span className="text-muted">—</span> : (
                    <span className="block w-24">
                      <span className="text-xs font-bold tabular-nums">{row.daysOfCover > 365 ? 'Over a year' : `${row.daysOfCover} days`}</span>
                      <span className="mt-1 block h-1.5 rounded-full bg-surface-2">
                        <span className={cn('block h-1.5 rounded-full',
                          row.risk === 'critical' ? 'bg-bad' : row.risk === 'soon' ? 'bg-warn' : 'bg-good')}
                          style={{ width: `${Math.min(row.daysOfCover / 60, 1) * 100}%` }} />
                      </span>
                    </span>
                  )),
                },
                {
                  header: 'Order by',
                  cell: (row) => (row.orderInDays === null ? <Badge>Not moving</Badge>
                    : row.orderInDays === 0 ? <Badge tone={row.risk === 'critical' ? 'bad' : 'warn'}>Today</Badge>
                    : <Badge tone={row.risk === 'soon' ? 'warn' : 'good'}>{dateIn(row.orderInDays)}</Badge>),
                },
                {
                  header: 'Suggested', align: 'right',
                  cell: (row) => (row.suggestedQuantity
                    ? <span className="font-bold">{formatNumber(row.suggestedQuantity)}</span>
                    : <span className="text-muted">—</span>),
                },
              ]}
            />
          )}
        </DataState>
        <p className="border-t border-line px-4 py-3 text-xs text-muted">
          Suggestions cover the lead time plus 30 days. Stock already on order is not subtracted, so check{' '}
          <Link to="/purchase-orders" className="font-bold text-brand hover:underline">purchase orders</Link> before ordering.
        </p>
      </Card>
    </>
  );
}
