import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, Check, ShoppingCart } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '../components/ui/Badge';
import { Button, IconButton } from '../components/ui/Button';
import { Card, PageHeader } from '../components/ui/Card';
import { DataState, EmptyState } from '../components/ui/DataState';
import { Toolbar } from '../components/ui/Input';
import { Table } from '../components/ui/Table';
import { api } from '../lib/api';
import { formatDateTime, formatNumber, titleCase } from '../lib/format';
import { useSuppliers } from '../lib/queries';
import type { StockAlert } from '../lib/types';

export default function AlertsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const suppliers = useSuppliers();
  const [history, setHistory] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);

  const alerts = useQuery({
    queryKey: ['alerts', history ? 'all' : 'active'],
    queryFn: () => api<StockAlert[]>('/api/inventory/alerts', { params: { includeResolved: history } }),
  });
  const acknowledge = useMutation({
    meta: { toastError: true },
    mutationFn: (id: number) => api(`/api/inventory/alerts/${id}/acknowledge`, { method: 'PATCH' }),
    onSuccess: () => {
      toast.success('Alert acknowledged');
      void queryClient.invalidateQueries({ queryKey: ['alerts'] });
    },
  });

  /** Opens a new order already filled in from the chosen alerts. */
  const reorder = (chosen: StockAlert[]) => {
    if (new Set(chosen.map((a) => a.supplierId)).size > 1) {
      toast.error('Choose products from a single supplier for one order');
      return;
    }
    const supplier = chosen[0]?.supplierId;
    const lines = chosen.map((a) => `${a.productId}:${a.suggestedQuantity}`).join(',');
    navigate(`/purchase-orders/new?${supplier ? `supplier=${supplier}&` : ''}lines=${lines}`);
  };

  const toggle = (id: number) =>
    setSelected((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));
  const chosen = (alerts.data ?? []).filter((a) => selected.includes(a.id) && a.status !== 'RESOLVED');

  return (
    <>
      <PageHeader title="Low stock alerts" description="Raised when a product's total stock reaches its reorder level."
        actions={
          <Button icon={ShoppingCart} disabled={!chosen.length} onClick={() => reorder(chosen)}>
            Order selected{chosen.length > 0 && ` (${chosen.length})`}
          </Button>
        } />
      <Card>
        <Toolbar>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-(--brand)" checked={history}
              onChange={(e) => setHistory(e.target.checked)} />
            Include resolved alerts
          </label>
        </Toolbar>
        <DataState query={alerts} isEmpty={(list) => list.length === 0}
          empty={<EmptyState icon={BellRing} title="No alerts" hint="Every product is above its reorder level." />}>
          {(list) => (
            <Table
              rows={list}
              rowKey={(a) => a.id}
              columns={[
                {
                  header: '',
                  cell: (a) => a.status !== 'RESOLVED' && (
                    <input type="checkbox" className="size-4 accent-(--brand)" aria-label={`Select ${a.productName}`}
                      checked={selected.includes(a.id)} onChange={() => toggle(a.id)} />
                  ),
                },
                {
                  header: 'Product',
                  cell: (a) => (
                    <div className="min-w-40">
                      <p className="font-bold">{a.productName}</p>
                      <p className="text-xs text-muted">
                        {a.sku} · {suppliers.data?.find((s) => s.id === a.supplierId)?.name ?? 'No supplier'}
                      </p>
                    </div>
                  ),
                },
                {
                  header: 'On hand',
                  align: 'right',
                  cell: (a) => (
                    <Badge tone={a.status === 'RESOLVED' ? 'good' : a.currentQuantity === 0 ? 'bad' : 'warn'}>
                      {formatNumber(a.currentQuantity)} of {formatNumber(a.reorderLevel)}
                    </Badge>
                  ),
                },
                { header: 'Suggested', align: 'right', cell: (a) => formatNumber(a.suggestedQuantity) },
                { header: 'Raised', className: 'hidden whitespace-nowrap 2xl:table-cell', cell: (a) => formatDateTime(a.createdAt) },
                {
                  header: 'Status',
                  cell: (a) => (
                    <div>
                      <p className="text-xs font-semibold">{titleCase(a.status)}</p>
                      {a.acknowledgedBy && <p className="text-[11px] text-muted">{a.acknowledgedBy}</p>}
                    </div>
                  ),
                },
                {
                  header: '',
                  align: 'right',
                  cell: (a) => a.status !== 'RESOLVED' && (
                    <div className="flex justify-end gap-1">
                      {a.status === 'OPEN' && (
                        <IconButton label={`Acknowledge ${a.productName}`} icon={Check} onClick={() => acknowledge.mutate(a.id)} />
                      )}
                      <Button variant="secondary" size="sm" icon={ShoppingCart} onClick={() => reorder([a])}>Order</Button>
                    </div>
                  ),
                },
              ]}
            />
          )}
        </DataState>
      </Card>
    </>
  );
}
