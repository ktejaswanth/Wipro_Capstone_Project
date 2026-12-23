import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Archive, Award, Boxes, Download, IndianRupee } from 'lucide-react';
import { BarList } from '../components/charts/BarList';
import { TrendChart } from '../components/charts/TrendChart';
import { Badge, type Tone } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, PageHeader, StatCard } from '../components/ui/Card';
import { DataState, EmptyState } from '../components/ui/DataState';
import { Select } from '../components/ui/Input';
import { Table } from '../components/ui/Table';
import { api } from '../lib/api';
import { downloadCsv } from '../lib/csv';
import { formatCompactMoney, formatMoney, formatNumber } from '../lib/format';
import { useWarehouses } from '../lib/queries';
import type { AbcRow, DeadStockRow, ReportSummary, TrendPoint, Valuation } from '../lib/types';

const gradeTones: Record<AbcRow['grade'], Tone> = { A: 'brand', B: 'info', C: 'neutral' };

export default function ReportsPage() {
  const [range, setRange] = useState(30);
  const [idleDays, setIdleDays] = useState(30);
  const warehouses = useWarehouses();

  const summary = useQuery({
    queryKey: ['reports', 'summary'],
    queryFn: () => api<ReportSummary>('/api/inventory/reports/summary'),
  });
  const valuation = useQuery({
    queryKey: ['reports', 'valuation'],
    queryFn: () => api<Valuation>('/api/inventory/reports/valuation'),
  });
  const trend = useQuery({
    queryKey: ['reports', 'trend', range],
    queryFn: () => api<TrendPoint[]>('/api/inventory/reports/trend', { params: { days: range } }),
  });
  const abc = useQuery({
    queryKey: ['reports', 'abc'],
    queryFn: () => api<AbcRow[]>('/api/inventory/reports/abc'),
  });
  const idle = useQuery({
    queryKey: ['reports', 'dead-stock', idleDays],
    queryFn: () => api<DeadStockRow[]>('/api/inventory/reports/dead-stock', { params: { days: idleDays } }),
  });

  const warehouseName = (id: number) =>
    warehouses.data?.find((warehouse) => warehouse.id === id)?.name ?? `Warehouse ${id}`;
  const classA = abc.data?.filter((row) => row.grade === 'A').length;
  const idleValue = idle.data?.reduce((total, row) => total + row.value, 0);

  const exportValuation = () =>
    downloadCsv('stock-valuation.csv', ['Group', 'Name', 'Units', 'Value'], [
      ...(valuation.data?.byCategory ?? []).map((row) => ['Category', row.category, row.units, row.value]),
      ...(valuation.data?.byWarehouse ?? []).map((row) =>
        ['Warehouse', warehouseName(row.warehouseId), row.units, row.value]),
    ]);

  return (
    <>
      <PageHeader title="Reports" description="What your stock is worth, what sells, and what is just sitting."
        actions={
          <Button variant="secondary" icon={Download} disabled={!valuation.data} onClick={exportValuation}>
            Export valuation
          </Button>
        } />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Stock value at cost" icon={IndianRupee}
          value={summary.data ? formatCompactMoney(summary.data.stockValue) : '—'} />
        <StatCard label="Units on hand" icon={Boxes} tone="info"
          value={summary.data ? formatNumber(summary.data.totalUnits) : '—'} />
        <StatCard label="Class A products" icon={Award} tone="good" value={classA ?? '—'}
          hint="Drive 80% of consumption value" />
        <StatCard label="Idle stock value" icon={Archive} tone="warn"
          value={idleValue === undefined ? '—' : formatCompactMoney(idleValue)}
          hint={`Nothing shipped in ${idleDays} days`} />
      </div>

      <Card className="mt-4">
        <CardHeader title="Stock movement" subtitle="Units received and shipped per day"
          action={
            <Select aria-label="Period" value={range} onChange={(e) => setRange(Number(e.target.value))}>
              {[30, 60, 90].map((days) => <option key={days} value={days}>Last {days} days</option>)}
            </Select>
          } />
        <DataState query={trend}>{(data) => <TrendChart data={data} />}</DataState>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Value by category" />
          <DataState query={valuation} isEmpty={(data) => data.byCategory.length === 0}>
            {(data) => (
              <BarList format={formatCompactMoney}
                items={data.byCategory.map((row) => ({
                  label: row.category, value: row.value, note: `${formatNumber(row.units)} units`,
                }))} />
            )}
          </DataState>
        </Card>
        <Card>
          <CardHeader title="Value by warehouse" />
          <DataState query={valuation} isEmpty={(data) => data.byWarehouse.length === 0}>
            {(data) => (
              <BarList format={formatCompactMoney}
                items={data.byWarehouse.map((row) => ({
                  label: warehouseName(row.warehouseId), value: row.value, note: `${row.products} products`,
                }))} />
            )}
          </DataState>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader title="ABC analysis"
          subtitle="Products ranked by the value shipped in the last 90 days"
          action={
            <Button variant="ghost" size="sm" icon={Download} disabled={!abc.data?.length}
              onClick={() => downloadCsv('abc-analysis.csv',
                ['Grade', 'SKU', 'Product', 'Units shipped', 'Value', 'Cumulative share %'],
                (abc.data ?? []).map((row) =>
                  [row.grade, row.sku, row.productName, row.unitsSold, row.consumptionValue, row.cumulativeShare]))}>
              CSV
            </Button>
          } />
        <div className="mt-2 px-2 pb-2">
          <DataState query={abc} isEmpty={(rows) => rows.length === 0}
            empty={<EmptyState title="No outward movement yet" hint="Grades appear once stock starts shipping." />}>
            {(rows) => (
              <Table rows={rows} rowKey={(row) => row.productId}
                columns={[
                  { header: 'Grade', cell: (row) => <Badge tone={gradeTones[row.grade]}>{row.grade}</Badge> },
                  {
                    header: 'Product',
                    cell: (row) => (
                      <>
                        <span className="block font-semibold">{row.productName}</span>
                        <span className="block text-xs text-muted">{row.sku}</span>
                      </>
                    ),
                  },
                  { header: 'Units shipped', align: 'right', cell: (row) => formatNumber(row.unitsSold) },
                  { header: 'Value', align: 'right', cell: (row) => formatMoney(row.consumptionValue) },
                  {
                    header: 'Cumulative', align: 'right', className: 'hidden sm:table-cell',
                    cell: (row) => `${row.cumulativeShare}%`,
                  },
                ]} />
            )}
          </DataState>
        </div>
      </Card>

      <Card className="mt-4">
        <CardHeader title="Idle stock" subtitle="On the shelf with nothing shipped in the period"
          action={
            <div className="flex items-center gap-2">
              <Select aria-label="Idle period" value={idleDays} onChange={(e) => setIdleDays(Number(e.target.value))}>
                {[7, 30, 60, 90].map((days) => <option key={days} value={days}>{days} days</option>)}
              </Select>
              <Button variant="ghost" size="sm" icon={Download} disabled={!idle.data?.length}
                onClick={() => downloadCsv('idle-stock.csv', ['SKU', 'Product', 'Units', 'Value'],
                  (idle.data ?? []).map((row) => [row.sku, row.productName, row.quantity, row.value]))}>
                CSV
              </Button>
            </div>
          } />
        <div className="mt-2 px-2 pb-2">
          <DataState query={idle} isEmpty={(rows) => rows.length === 0}
            empty={<EmptyState title="Everything in stock has moved" />}>
            {(rows) => (
              <Table rows={rows} rowKey={(row) => row.productId}
                columns={[
                  {
                    header: 'Product',
                    cell: (row) => (
                      <>
                        <span className="block font-semibold">{row.productName}</span>
                        <span className="block text-xs text-muted">{row.sku}</span>
                      </>
                    ),
                  },
                  { header: 'Units', align: 'right', cell: (row) => formatNumber(row.quantity) },
                  { header: 'Value tied up', align: 'right', cell: (row) => formatMoney(row.value) },
                ]} />
            )}
          </DataState>
        </div>
      </Card>
    </>
  );
}
