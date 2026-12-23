import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Ban, Check, PackageCheck, Printer, Send, Truck, X } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { OrderStatusBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, PageHeader } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataState } from '../components/ui/DataState';
import { Table } from '../components/ui/Table';
import { api } from '../lib/api';
import { cn } from '../lib/cn';
import { formatDate, formatDateTime, formatMoney, formatPrice, titleCase } from '../lib/format';
import type { OrderDetail, OrderStatus } from '../lib/types';
import { ReceiveGoodsModal } from './ReceiveGoodsModal';

const steps: { status: OrderStatus; label: string }[] = [
  { status: 'DRAFT', label: 'Draft' },
  { status: 'PENDING_APPROVAL', label: 'Approval' },
  { status: 'APPROVED', label: 'Approved' },
  { status: 'ORDERED', label: 'Sent to supplier' },
  { status: 'RECEIVED', label: 'Received' },
];

function Progress({ status }: { status: OrderStatus }) {
  if (status === 'REJECTED' || status === 'CANCELLED') return null;
  const reached = status === 'PARTIALLY_RECEIVED' ? 3 : steps.findIndex((s) => s.status === status);
  return (
    <ol className="mb-4 flex overflow-x-auto">
      {steps.map((step, index) => (
        <li key={step.status} className="min-w-28 flex-1">
          <div className={cn('h-1.5 rounded-full', index === 0 ? '' : 'ml-1', index <= reached ? 'bg-brand' : 'bg-surface-2')} />
          <p className={cn('mt-2 flex items-center gap-1 text-xs font-semibold', index <= reached ? 'text-ink' : 'text-muted')}>
            {index <= reached && <Check className="size-3 text-brand" />}
            {step.label}
          </p>
        </li>
      ))}
    </ol>
  );
}

type Action = 'submit' | 'approve' | 'reject' | 'order' | 'cancel';

const dialogs: Record<Action, { title: string; message: string; confirm: string; success: string; comment?: string }> = {
  submit: { title: 'Submit for approval?', message: 'A manager or admin will be notified.', confirm: 'Submit', success: 'Order submitted' },
  approve: { title: 'Approve this order?', message: 'It can then be sent to the supplier.', confirm: 'Approve', success: 'Order approved', comment: 'Comment (optional)' },
  reject: { title: 'Reject this order?', message: 'The requester will see your reason.', confirm: 'Reject', success: 'Order rejected', comment: 'Reason' },
  order: { title: 'Mark as sent to supplier?', message: 'Goods can be received once this is done.', confirm: 'Mark as sent', success: 'Order marked as sent' },
  cancel: { title: 'Cancel this order?', message: 'This cannot be undone.', confirm: 'Cancel order', success: 'Order cancelled', comment: 'Reason (optional)' },
};

export default function PurchaseOrderDetailPage() {
  const { id } = useParams();
  const { user, hasRole } = useAuth();
  const [action, setAction] = useState<Action | null>(null);
  const [receiving, setReceiving] = useState(false);
  const order = useQuery({
    queryKey: ['orders', id],
    queryFn: () => api<OrderDetail>(`/api/purchase-orders/${id}`),
  });

  const buttons = (data: OrderDetail) => {
    const status = data.summary.status;
    const approver = hasRole('ADMIN', 'MANAGER');
    const ownOrder = data.createdById === user?.id && !hasRole('ADMIN');
    return (
      <>
        <Button variant="ghost" icon={Printer} onClick={() => window.print()}>Print</Button>
        {approver && ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'ORDERED'].includes(status) && (
          <Button variant="danger" icon={Ban} onClick={() => setAction('cancel')}>Cancel</Button>
        )}
        {status === 'DRAFT' && <Button icon={Send} onClick={() => setAction('submit')}>Submit for approval</Button>}
        {status === 'PENDING_APPROVAL' && approver && (
          <>
            <Button variant="secondary" icon={X} onClick={() => setAction('reject')}>Reject</Button>
            <Button icon={Check} disabled={ownOrder} title={ownOrder ? 'Someone else must approve your order' : undefined}
              onClick={() => setAction('approve')}>Approve</Button>
          </>
        )}
        {status === 'APPROVED' && approver && <Button icon={Truck} onClick={() => setAction('order')}>Mark as sent</Button>}
        {(status === 'ORDERED' || status === 'PARTIALLY_RECEIVED') && (
          <Button icon={PackageCheck} onClick={() => setReceiving(true)}>Receive goods</Button>
        )}
      </>
    );
  };

  return (
    <>
      <Link to="/purchase-orders" className="mb-2 inline-flex items-center gap-1 text-xs font-bold text-muted hover:text-brand print:hidden">
        <ArrowLeft className="size-3.5" /> Purchase orders
      </Link>
      <DataState query={order} rows={8}>
        {(data) => (
          <>
            <PageHeader title={data.summary.poNumber}
              description={`${data.summary.supplierName} → ${data.summary.warehouseName}`}
              actions={<div className="flex flex-wrap gap-2 print:hidden">{buttons(data)}</div>} />
            <Progress status={data.summary.status} />

            <Card className="grid gap-4 p-5 sm:grid-cols-4">
              {[
                ['Status', <OrderStatusBadge key="s" status={data.summary.status} />],
                ['Total', formatMoney(data.summary.totalAmount)],
                ['Expected', formatDate(data.summary.expectedDate)],
                ['Approved by', data.approvedByName ?? '—'],
              ].map(([label, value]) => (
                <div key={label as string}>
                  <p className="text-xs text-muted">{label}</p>
                  <div className="mt-1 text-sm font-bold">{value}</div>
                </div>
              ))}
              {data.notes && <p className="text-sm text-muted sm:col-span-4">{data.notes}</p>}
            </Card>

            <div className="mt-4 grid gap-4 xl:grid-cols-3">
              <Card className="xl:col-span-2">
                <CardHeader title="Order lines" />
                <div className="mt-2">
                  <Table
                    rows={data.lines}
                    rowKey={(l) => l.id}
                    columns={[
                      { header: 'Product', cell: (l) => (<div><p className="font-bold">{l.productName}</p><p className="text-xs text-muted">{l.sku}</p></div>) },
                      { header: 'Ordered', align: 'right', cell: (l) => l.quantity },
                      {
                        header: 'Received',
                        align: 'right',
                        cell: (l) => (
                          <span className={cn('font-bold', l.receivedQuantity === l.quantity && 'text-good')}>{l.receivedQuantity}</span>
                        ),
                      },
                      { header: 'Unit price', align: 'right', className: 'hidden md:table-cell', cell: (l) => formatPrice(l.unitPrice) },
                      { header: 'Line total', align: 'right', cell: (l) => formatMoney(l.lineTotal) },
                    ]}
                  />
                </div>
              </Card>
              <Card>
                <CardHeader title="History" />
                <ol className="p-5">
                  {[...data.history].reverse().map((entry, index) => (
                    <li key={index} className="relative border-l border-line pb-4 pl-4 last:pb-0">
                      <span className="absolute -left-[5px] top-1 size-2.5 rounded-full bg-brand" />
                      <p className="text-sm font-bold">{titleCase(entry.status)}</p>
                      <p className="text-xs text-muted">{entry.actor} · {formatDateTime(entry.occurredAt)}</p>
                      {entry.comment && <p className="mt-1 text-xs">{entry.comment}</p>}
                    </li>
                  ))}
                </ol>
              </Card>
            </div>

            {action && (
              <ConfirmDialog
                title={dialogs[action].title}
                message={dialogs[action].message}
                confirmLabel={dialogs[action].confirm}
                commentLabel={dialogs[action].comment}
                commentRequired={action === 'reject'}
                danger={action === 'reject' || action === 'cancel'}
                successMessage={dialogs[action].success}
                onClose={() => setAction(null)}
                onConfirm={(comment) =>
                  api(`/api/purchase-orders/${data.summary.id}/${action}`, { method: 'POST', body: { comment } })
                }
              />
            )}
            {receiving && <ReceiveGoodsModal order={data} onClose={() => setReceiving(false)} />}
          </>
        )}
      </DataState>
    </>
  );
}
