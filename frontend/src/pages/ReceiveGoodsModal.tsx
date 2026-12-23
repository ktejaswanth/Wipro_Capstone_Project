import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '../components/ui/Button';
import { controlClass } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { api } from '../lib/api';
import type { OrderDetail } from '../lib/types';

/** Records what actually arrived, which may be less than was ordered. */
export function ReceiveGoodsModal({ order, onClose }: { order: OrderDetail; onClose: () => void }) {
  const queryClient = useQueryClient();
  const open = order.lines.filter((line) => line.receivedQuantity < line.quantity);
  const [quantities, setQuantities] = useState<Record<number, string>>(() =>
    Object.fromEntries(open.map((line) => [line.id, String(line.quantity - line.receivedQuantity)])));

  const receive = useMutation({
    mutationFn: () => {
      const lines = open
        .map((line) => ({ lineId: line.id, quantity: Number(quantities[line.id] || 0) }))
        .filter((line) => line.quantity > 0);
      if (!lines.length) throw new Error('Enter a quantity for at least one line');
      return api(`/api/purchase-orders/${order.summary.id}/receive`, { method: 'POST', body: { lines } });
    },
    onSuccess: () => {
      toast.success('Delivery recorded. Stock is being updated');
      // Inventory books the stock from a message, so refresh again shortly after.
      void queryClient.invalidateQueries();
      setTimeout(() => void queryClient.invalidateQueries(), 2000);
      onClose();
    },
  });

  return (
    <Modal title={`Receive ${order.summary.poNumber}`} description={`Into ${order.summary.warehouseName}`}
      onClose={onClose} wide>
      {receive.error && <p className="mb-3 rounded-xl bg-bad-soft px-3 py-2 text-sm text-bad" role="alert">{receive.error.message}</p>}
      <ul className="space-y-3">
        {open.map((line) => (
          <li key={line.id} className="flex items-center justify-between gap-4">
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold">{line.productName}</span>
              <span className="block text-xs text-muted">{line.quantity - line.receivedQuantity} still expected</span>
            </span>
            <input type="number" min={0} max={line.quantity - line.receivedQuantity} aria-label={`Received ${line.productName}`}
              className={`${controlClass} w-28!`} value={quantities[line.id]}
              onChange={(e) => setQuantities({ ...quantities, [line.id]: e.target.value })} />
          </li>
        ))}
      </ul>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button loading={receive.isPending} onClick={() => receive.mutate()}>Record delivery</Button>
      </div>
    </Modal>
  );
}
