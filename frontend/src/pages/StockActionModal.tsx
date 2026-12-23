import { useAuth } from '../auth/AuthContext';
import { FormModal } from '../components/ui/FormModal';
import type { Field, Values } from '../components/ui/form';
import { api } from '../lib/api';
import { formatNumber } from '../lib/format';
import { useProductLookup, useWarehouses } from '../lib/queries';
import type { StockRow } from '../lib/types';

export type StockAction = 'inward' | 'outward' | 'transfer' | 'adjust';

const titles: Record<StockAction, { title: string; success: string; submit: string }> = {
  inward: { title: 'Stock in', success: 'Stock received', submit: 'Receive stock' },
  outward: { title: 'Stock out', success: 'Stock dispatched', submit: 'Dispatch stock' },
  transfer: { title: 'Transfer between warehouses', success: 'Stock transferred', submit: 'Transfer' },
  adjust: { title: 'Adjust after a count', success: 'Stock adjusted', submit: 'Save count' },
};

/** One dialog for the four ways stock can change. */
export function StockActionModal({ action, row, stock, onClose }: {
  action: StockAction;
  row?: StockRow;
  stock: StockRow[];
  onClose: () => void;
}) {
  const { hasRole } = useAuth();
  const products = useProductLookup();
  const warehouses = useWarehouses();
  const warehouseOptions = (warehouses.data ?? []).filter((w) => w.active).map((w) => ({ value: w.id, label: w.name }));

  const product: Field = {
    name: 'productId', label: 'Product', type: 'select', required: true, full: true,
    options: (products.data ?? []).map((p) => ({ value: p.id, label: `${p.name} (${p.sku})` })),
  };
  const warehouse = (name: string, label: string): Field =>
    ({ name, label, type: 'select', required: true, options: warehouseOptions });
  const quantity: Field = { name: 'quantity', label: 'Quantity', type: 'number', min: 1, required: true };
  const reason = (required: boolean): Field =>
    ({ name: 'reason', label: 'Reason', required, maxLength: 250, full: true });
  const date: Field[] = hasRole('ADMIN', 'MANAGER')
    ? [{ name: 'date', label: 'Posting date', type: 'date', hint: 'Leave empty for today' }]
    : [];

  const fields: Record<StockAction, Field[]> = {
    inward: [product, warehouse('warehouseId', 'Warehouse'), quantity,
      { name: 'binLocation', label: 'Bin location', maxLength: 30, placeholder: 'A1-03' }, ...date, reason(false)],
    outward: [product, warehouse('warehouseId', 'Warehouse'), quantity, ...date, reason(false)],
    transfer: [product, warehouse('warehouseId', 'From'), warehouse('toWarehouseId', 'To'), quantity, reason(false)],
    adjust: [product, warehouse('warehouseId', 'Warehouse'),
      { name: 'quantity', label: 'Counted quantity', type: 'number', min: 0, required: true }, reason(true)],
  };

  const available = (values: Values) =>
    stock.find((s) => String(s.productId) === values.productId && String(s.warehouseId) === values.warehouseId)
      ?.quantity ?? 0;

  const submit = (values: Values) => {
    const base = { productId: Number(values.productId), reason: values.reason || null };
    const at = values.date && values.date !== new Date().toLocaleDateString('en-CA')
      ? new Date(`${values.date}T12:00:00`).toISOString()
      : null;
    const body = action === 'transfer'
      ? { ...base, fromWarehouseId: Number(values.warehouseId), toWarehouseId: Number(values.toWarehouseId), quantity: Number(values.quantity) }
      : action === 'adjust'
        ? { ...base, warehouseId: Number(values.warehouseId), countedQuantity: Number(values.quantity) }
        : { ...base, warehouseId: Number(values.warehouseId), quantity: Number(values.quantity), binLocation: values.binLocation || null, occurredAt: at };
    return api(`/api/inventory/${action}`, { method: 'POST', body });
  };

  return (
    <FormModal
      title={titles[action].title}
      fields={fields[action]}
      initial={row ? { productId: String(row.productId), warehouseId: String(row.warehouseId) } : {}}
      submitLabel={titles[action].submit}
      successMessage={titles[action].success}
      onSubmit={submit}
      onClose={onClose}
      extra={(values) =>
        values.productId && values.warehouseId ? (
          <p className="mt-4 rounded-xl bg-surface-2 px-3 py-2 text-xs">
            On hand in this warehouse: <span className="font-bold">{formatNumber(available(values))}</span>
          </p>
        ) : null
      }
    />
  );
}
