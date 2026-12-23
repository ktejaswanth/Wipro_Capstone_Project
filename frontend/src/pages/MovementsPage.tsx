import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Download, History } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, type Tone } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, PageHeader } from '../components/ui/Card';
import { DataState, EmptyState } from '../components/ui/DataState';
import { Select, Toolbar } from '../components/ui/Input';
import { Pagination, Table } from '../components/ui/Table';
import { api } from '../lib/api';
import { downloadCsv } from '../lib/csv';
import { formatDateTime, titleCase } from '../lib/format';
import { useProductLookup, useWarehouses } from '../lib/queries';
import type { Movement, MovementType, Page } from '../lib/types';

const tones: Record<MovementType, Tone> = {
  INWARD: 'good',
  OUTWARD: 'info',
  TRANSFER_IN: 'brand',
  TRANSFER_OUT: 'brand',
  ADJUSTMENT: 'warn',
};

export default function MovementsPage() {
  const [type, setType] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [productId, setProductId] = useState('');
  const [page, setPage] = useState(0);
  const warehouses = useWarehouses();
  const products = useProductLookup();

  const filters = { type, warehouseId, productId };
  const movements = useQuery({
    queryKey: ['movements', filters, page],
    queryFn: () => api<Page<Movement>>('/api/inventory/movements', { params: { ...filters, page, size: 15 } }),
    placeholderData: keepPreviousData,
  });
  const warehouseName = (id: number) => warehouses.data?.find((w) => w.id === id)?.name ?? `#${id}`;
  const filter = (set: (value: string) => void) => (event: { target: { value: string } }) => {
    set(event.target.value);
    setPage(0);
  };

  const exportCsv = async () => {
    try {
      const result = await api<Page<Movement>>('/api/inventory/movements', { params: { ...filters, size: 500 } });
      downloadCsv('stock-ledger.csv',
        ['date', 'reference', 'type', 'sku', 'product', 'warehouse', 'quantity', 'balance', 'by', 'reason'],
        result.content.map((m) => [m.createdAt, m.reference, m.type, m.sku, m.productName,
          warehouseName(m.warehouseId), m.quantity, m.balanceAfter, m.performedBy, m.reason]));
      if (result.totalElements > 500) toast.info('Only the latest 500 rows were exported');
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  return (
    <>
      <PageHeader title="Stock ledger" description="Every change to stock, who made it and why."
        actions={<Button variant="secondary" icon={Download} onClick={() => void exportCsv()}>Export</Button>} />
      <Card>
        <Toolbar>
          <Select aria-label="Type" value={type} onChange={filter(setType)}>
            <option value="">All types</option>
            {Object.keys(tones).map((t) => <option key={t} value={t}>{titleCase(t)}</option>)}
          </Select>
          <Select aria-label="Warehouse" value={warehouseId} onChange={filter(setWarehouseId)}>
            <option value="">All warehouses</option>
            {warehouses.data?.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </Select>
          <Select aria-label="Product" value={productId} onChange={filter(setProductId)}>
            <option value="">All products</option>
            {products.data?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Toolbar>
        <DataState query={movements} isEmpty={(result) => result.content.length === 0}
          empty={<EmptyState icon={History} title="No movements match" />}>
          {(result) => (
            <>
              <Table
                rows={result.content}
                rowKey={(m) => m.id}
                columns={[
                  { header: 'When', cell: (m) => <span className="whitespace-nowrap">{formatDateTime(m.createdAt)}</span> },
                  {
                    header: 'Product',
                    cell: (m) => (
                      <div className="min-w-36">
                        <p className="font-bold">{m.productName}</p>
                        <p className="text-xs text-muted">{m.reference}</p>
                      </div>
                    ),
                  },
                  { header: 'Type', cell: (m) => <Badge tone={tones[m.type]}>{titleCase(m.type)}</Badge> },
                  { header: 'Warehouse', className: 'hidden lg:table-cell', cell: (m) => warehouseName(m.warehouseId) },
                  { header: 'Change', align: 'right', cell: (m) => <span className="font-bold">{m.quantity > 0 && '+'}{m.quantity}</span> },
                  { header: 'Balance', align: 'right', cell: (m) => m.balanceAfter },
                  {
                    header: 'By',
                    className: 'hidden xl:table-cell',
                    cell: (m) => (
                      <div>
                        <p>{m.performedBy}</p>
                        <p className="max-w-48 truncate text-xs text-muted">{m.reason}</p>
                      </div>
                    ),
                  },
                ]}
              />
              <Pagination page={result.page} totalPages={result.totalPages} totalElements={result.totalElements} onChange={setPage} />
            </>
          )}
        </DataState>
      </Card>
    </>
  );
}
