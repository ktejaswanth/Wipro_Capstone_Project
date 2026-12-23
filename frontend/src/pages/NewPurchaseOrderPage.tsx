import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus, Send, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button, IconButton } from '../components/ui/Button';
import { Card, CardHeader, PageHeader } from '../components/ui/Card';
import { controlClass } from '../components/ui/Input';
import { api } from '../lib/api';
import { formatMoney } from '../lib/format';
import { useProductLookup, useSuppliers, useWarehouses } from '../lib/queries';
import type { OrderDetail } from '../lib/types';

interface Line {
  key: number;
  productId: string;
  quantity: string;
  unitPrice: string;
}

let nextKey = 1;
const emptyLine = (productId = '', quantity = ''): Line => ({ key: nextKey++, productId, quantity, unitPrice: '' });

export default function NewPurchaseOrderPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params] = useSearchParams();
  const suppliers = useSuppliers();
  const warehouses = useWarehouses();
  const products = useProductLookup();

  const [supplierId, setSupplierId] = useState(params.get('supplier') ?? '');
  const [warehouseId, setWarehouseId] = useState('');
  const [expectedDate, setExpectedDate] = useState('');
  const [notes, setNotes] = useState('');
  // Low stock alerts arrive as ?lines=productId:quantity,…
  const [lines, setLines] = useState<Line[]>(() => {
    const preset = params.get('lines')?.split(',').map((pair) => emptyLine(...(pair.split(':') as [string, string])));
    return preset?.length ? preset : [emptyLine()];
  });
  const [problem, setProblem] = useState('');

  const product = (id: string) => products.data?.find((p) => String(p.id) === id);
  const priceOf = (line: Line) => Number(line.unitPrice || product(line.productId)?.costPrice || 0);
  const total = lines.reduce((sum, line) => sum + priceOf(line) * Number(line.quantity || 0), 0);
  const update = (key: number, change: Partial<Line>) =>
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...change } : line)));

  const save = useMutation({
    mutationFn: async (submit: boolean) => {
      const order = await api<OrderDetail>('/api/purchase-orders', {
        method: 'POST',
        body: {
          supplierId: Number(supplierId),
          warehouseId: Number(warehouseId),
          expectedDate: expectedDate || null,
          notes: notes || null,
          lines: lines.map((line) => ({
            productId: Number(line.productId),
            quantity: Number(line.quantity),
            unitPrice: line.unitPrice ? Number(line.unitPrice) : null,
          })),
        },
      });
      if (submit) {
        // The draft already exists, so a failed submit still lands on its page.
        await api(`/api/purchase-orders/${order.summary.id}/submit`, { method: 'POST' })
          .catch((error: Error) => toast.error(`Saved as a draft: ${error.message}`));
      }
      return order;
    },
    onSuccess: (order) => {
      toast.success(`${order.summary.poNumber} created`);
      void queryClient.invalidateQueries();
      navigate(`/purchase-orders/${order.summary.id}`);
    },
    onError: (error) => setProblem(error.message),
  });

  const attempt = (submit: boolean) => {
    const ids = lines.map((line) => line.productId);
    const issue = !supplierId ? 'Choose a supplier'
      : !warehouseId ? 'Choose the receiving warehouse'
      : lines.some((l) => !l.productId) ? 'Choose a product on every line'
      : lines.some((l) => !Number.isInteger(Number(l.quantity)) || Number(l.quantity) < 1) ? 'Every quantity must be a whole number of at least 1'
      : new Set(ids).size !== ids.length ? 'Each product can appear only once'
      : '';
    setProblem(issue);
    if (!issue) save.mutate(submit);
  };

  const today = new Date().toLocaleDateString('en-CA');

  return (
    <>
      <Link to="/purchase-orders" className="mb-2 inline-flex items-center gap-1 text-xs font-bold text-muted hover:text-brand">
        <ArrowLeft className="size-3.5" /> Purchase orders
      </Link>
      <PageHeader title="New purchase order" />
      {problem && <p className="mb-4 rounded-xl bg-bad-soft px-4 py-3 text-sm text-bad" role="alert">{problem}</p>}

      <Card className="grid gap-4 p-5 sm:grid-cols-3">
        <label className="text-xs font-semibold">
          Supplier *
          <select className={`${controlClass} mt-1.5 font-normal`} value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
            <option value="">Select…</option>
            {suppliers.data?.filter((s) => s.status === 'ACTIVE').map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.leadTimeDays} day lead)</option>
            ))}
          </select>
        </label>
        <label className="text-xs font-semibold">
          Deliver to *
          <select className={`${controlClass} mt-1.5 font-normal`} value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
            <option value="">Select…</option>
            {warehouses.data?.filter((w) => w.active).map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold">
          Expected date
          <input type="date" min={today} className={`${controlClass} mt-1.5 font-normal`} value={expectedDate}
            onChange={(e) => setExpectedDate(e.target.value)} />
          <span className="mt-1 block font-normal text-muted">Defaults to the supplier's lead time</span>
        </label>
      </Card>

      <Card className="mt-4">
        <CardHeader title="Order lines"
          action={<Button variant="secondary" size="sm" icon={Plus} onClick={() => setLines([...lines, emptyLine()])}>Add line</Button>} />
        <div className="space-y-2 p-5">
          {lines.map((line) => (
            <div key={line.key} className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[1fr_7rem_9rem_7rem_auto] sm:items-center">
              <select aria-label="Product" className={controlClass} value={line.productId}
                onChange={(e) => update(line.key, { productId: e.target.value })}>
                <option value="">Select a product…</option>
                {products.data?.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
              </select>
              <input aria-label="Quantity" type="number" min={1} placeholder="Qty" className={controlClass}
                value={line.quantity} onChange={(e) => update(line.key, { quantity: e.target.value })} />
              <input aria-label="Unit price" type="number" min={0} step={0.01} className={controlClass}
                placeholder={product(line.productId) ? String(product(line.productId)!.costPrice) : 'Unit price'}
                value={line.unitPrice} onChange={(e) => update(line.key, { unitPrice: e.target.value })} />
              <span className="self-center text-right text-sm font-bold tabular-nums">
                {formatMoney(priceOf(line) * Number(line.quantity || 0))}
              </span>
              <IconButton label="Remove line" icon={Trash2} disabled={lines.length === 1}
                onClick={() => setLines(lines.filter((l) => l.key !== line.key))} className="disabled:opacity-30" />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-line px-5 py-4">
          <span className="text-sm text-muted">Order total</span>
          <span className="text-xl font-extrabold">{formatMoney(total)}</span>
        </div>
      </Card>

      <Card className="mt-4 p-5">
        <label className="text-xs font-semibold">
          Notes for the supplier
          <textarea rows={3} maxLength={500} className={`${controlClass} mt-1.5 h-auto py-2 font-normal`} value={notes}
            onChange={(e) => setNotes(e.target.value)} />
        </label>
      </Card>

      <div className="mt-4 flex justify-end gap-2">
        <Button variant="secondary" icon={Save} disabled={save.isPending} onClick={() => attempt(false)}>Save draft</Button>
        <Button icon={Send} loading={save.isPending} onClick={() => attempt(true)}>Submit for approval</Button>
      </div>
    </>
  );
}
