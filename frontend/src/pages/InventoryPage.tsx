import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine, ClipboardCheck, Download, Layers } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Badge } from '../components/ui/Badge';
import { Button, IconButton } from '../components/ui/Button';
import { Card, PageHeader } from '../components/ui/Card';
import { DataState, EmptyState } from '../components/ui/DataState';
import { SearchInput, Select, Toolbar } from '../components/ui/Input';
import { Table } from '../components/ui/Table';
import { api } from '../lib/api';
import { downloadCsv } from '../lib/csv';
import { formatMoney, formatNumber } from '../lib/format';
import { useWarehouses } from '../lib/queries';
import type { StockRow } from '../lib/types';
import { StockActionModal, type StockAction } from './StockActionModal';

export default function InventoryPage() {
  const canAdjust = useAuth().hasRole('ADMIN', 'MANAGER');
  const [params, setParams] = useSearchParams();
  const warehouseId = params.get('warehouse') ?? '';
  const [search, setSearch] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const [modal, setModal] = useState<{ action: StockAction; row?: StockRow } | null>(null);
  const warehouses = useWarehouses();
  // Filtering happens here so the dialogs always know the quantity in every warehouse.
  const stock = useQuery({ queryKey: ['stock'], queryFn: () => api<StockRow[]>('/api/inventory/stock') });

  const warehouseName = (id: number) => warehouses.data?.find((w) => w.id === id)?.name ?? `#${id}`;
  const term = search.trim().toLowerCase();
  const visible = (rows: StockRow[]) =>
    rows.filter((r) =>
      (!warehouseId || String(r.warehouseId) === warehouseId)
      && (!term || `${r.productName} ${r.sku} ${r.binLocation ?? ''}`.toLowerCase().includes(term))
      && (!lowOnly || r.low));

  const exportCsv = () =>
    downloadCsv('stock.csv', ['sku', 'product', 'warehouse', 'bin', 'quantity', 'value'],
      visible(stock.data ?? []).map((r) =>
        [r.sku, r.productName, warehouseName(r.warehouseId), r.binLocation, r.quantity, r.value]));

  return (
    <>
      <PageHeader title="Stock" description="What is on hand, product by product and site by site."
        actions={
          <>
            <Button icon={ArrowDownToLine} onClick={() => setModal({ action: 'inward' })}>Stock in</Button>
            <Button variant="secondary" icon={ArrowUpFromLine} onClick={() => setModal({ action: 'outward' })}>Stock out</Button>
            <Button variant="secondary" icon={ArrowLeftRight} onClick={() => setModal({ action: 'transfer' })}>Transfer</Button>
            {canAdjust && (
              <Button variant="secondary" icon={ClipboardCheck} onClick={() => setModal({ action: 'adjust' })}>Adjust</Button>
            )}
          </>
        } />
      <Card>
        <Toolbar>
          <SearchInput placeholder="Search product, SKU or bin" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select aria-label="Warehouse" value={warehouseId}
            onChange={(e) => setParams(e.target.value ? { warehouse: e.target.value } : {}, { replace: true })}>
            <option value="">All warehouses</option>
            {warehouses.data?.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </Select>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-(--brand)" checked={lowOnly}
              onChange={(e) => setLowOnly(e.target.checked)} />
            Low stock only
          </label>
          <Button variant="ghost" size="sm" icon={Download} className="ml-auto" onClick={exportCsv}>Export</Button>
        </Toolbar>
        <DataState query={stock} isEmpty={(rows) => visible(rows).length === 0}
          empty={<EmptyState icon={Layers} title="No stock to show" hint="Receive stock or change the filters." />}>
          {(rows) => (
            <Table
              rows={visible(rows)}
              rowKey={(r) => r.id}
              columns={[
                {
                  header: 'Product',
                  cell: (r) => (
                    <div className="min-w-40">
                      <p className="font-bold">{r.productName}</p>
                      <p className="text-xs text-muted">{r.sku}</p>
                    </div>
                  ),
                },
                {
                  header: 'Location',
                  cell: (r) => (
                    <div className="whitespace-nowrap">
                      <p>{warehouseName(r.warehouseId)}</p>
                      <p className="text-xs text-muted">{r.binLocation ? `Bin ${r.binLocation}` : 'No bin'}</p>
                    </div>
                  ),
                },
                { header: 'Here', align: 'right', cell: (r) => <span className="font-bold">{formatNumber(r.quantity)}</span> },
                { header: 'All sites', align: 'right', className: 'hidden lg:table-cell', cell: (r) => formatNumber(r.totalQuantity) },
                { header: 'Value', align: 'right', className: 'hidden xl:table-cell', cell: (r) => formatMoney(r.value) },
                {
                  header: 'Level',
                  cell: (r) => r.totalQuantity === 0
                    ? <Badge tone="bad">Out of stock</Badge>
                    : r.low ? <Badge tone="warn">Low</Badge> : <Badge tone="good">Healthy</Badge>,
                },
                {
                  header: '',
                  align: 'right',
                  cell: (r) => (
                    <div className="flex justify-end">
                      <IconButton label={`Stock in ${r.productName}`} icon={ArrowDownToLine} onClick={() => setModal({ action: 'inward', row: r })} />
                      <IconButton label={`Stock out ${r.productName}`} icon={ArrowUpFromLine} onClick={() => setModal({ action: 'outward', row: r })} />
                      <IconButton label={`Transfer ${r.productName}`} icon={ArrowLeftRight} onClick={() => setModal({ action: 'transfer', row: r })} />
                    </div>
                  ),
                },
              ]}
            />
          )}
        </DataState>
      </Card>
      {modal && <StockActionModal action={modal.action} row={modal.row} stock={stock.data ?? []} onClose={() => setModal(null)} />}
    </>
  );
}
