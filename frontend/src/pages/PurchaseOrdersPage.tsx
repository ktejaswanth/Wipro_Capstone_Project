import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, ShoppingCart } from 'lucide-react';
import { OrderStatusBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, PageHeader } from '../components/ui/Card';
import { DataState, EmptyState } from '../components/ui/DataState';
import { SearchInput, Toolbar } from '../components/ui/Input';
import { Table } from '../components/ui/Table';
import { api } from '../lib/api';
import { cn } from '../lib/cn';
import { formatDate, formatMoney } from '../lib/format';
import type { OrderStatus, OrderSummary } from '../lib/types';

const tabs: { label: string; statuses: OrderStatus[] | null }[] = [
  { label: 'All', statuses: null },
  { label: 'Drafts', statuses: ['DRAFT'] },
  { label: 'To approve', statuses: ['PENDING_APPROVAL'] },
  { label: 'Approved', statuses: ['APPROVED'] },
  { label: 'In transit', statuses: ['ORDERED', 'PARTIALLY_RECEIVED'] },
  { label: 'Received', statuses: ['RECEIVED'] },
  { label: 'Closed', statuses: ['REJECTED', 'CANCELLED'] },
];

export default function PurchaseOrdersPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState(0);
  const [search, setSearch] = useState('');
  const orders = useQuery({ queryKey: ['orders'], queryFn: () => api<OrderSummary[]>('/api/purchase-orders') });

  const inTab = (order: OrderSummary, index: number) => tabs[index].statuses?.includes(order.status) ?? true;
  const visible = (list: OrderSummary[]) =>
    list.filter((o) => inTab(o, tab)
      && `${o.poNumber} ${o.supplierName} ${o.warehouseName}`.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <>
      <PageHeader title="Purchase orders" description="From draft to delivery."
        actions={<Button icon={Plus} onClick={() => navigate('/purchase-orders/new')}>New order</Button>} />
      <div className="mb-4 flex gap-1 overflow-x-auto" role="tablist">
        {tabs.map((item, index) => (
          <button key={item.label} type="button" role="tab" aria-selected={tab === index} onClick={() => setTab(index)}
            className={cn('whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition',
              tab === index ? 'bg-brand text-on-brand' : 'text-muted hover:bg-surface-2')}>
            {item.label}
            <span className="ml-1.5 text-xs opacity-70">{orders.data?.filter((o) => inTab(o, index)).length ?? 0}</span>
          </button>
        ))}
      </div>
      <Card>
        <Toolbar>
          <SearchInput placeholder="Search number, supplier or warehouse" value={search}
            onChange={(e) => setSearch(e.target.value)} />
        </Toolbar>
        <DataState query={orders} isEmpty={(list) => visible(list).length === 0}
          empty={<EmptyState icon={ShoppingCart} title="No orders here" />}>
          {(list) => (
            <Table
              rows={visible(list)}
              rowKey={(o) => o.id}
              onRowClick={(o) => navigate(`/purchase-orders/${o.id}`)}
              columns={[
                {
                  header: 'Order',
                  cell: (o) => (
                    <div className="whitespace-nowrap">
                      <a href={`/purchase-orders/${o.id}`} className="font-bold hover:text-brand"
                        onClick={(e) => e.preventDefault()}>{o.poNumber}</a>
                      <p className="text-xs text-muted">{o.lineCount} {o.lineCount === 1 ? 'line' : 'lines'} · {o.createdByName}</p>
                    </div>
                  ),
                },
                { header: 'Supplier', cell: (o) => o.supplierName },
                { header: 'Deliver to', className: 'hidden lg:table-cell', cell: (o) => o.warehouseName },
                { header: 'Expected', className: 'hidden md:table-cell', cell: (o) => <span className="whitespace-nowrap">{formatDate(o.expectedDate)}</span> },
                { header: 'Total', align: 'right', cell: (o) => <span className="font-bold">{formatMoney(o.totalAmount)}</span> },
                { header: 'Status', cell: (o) => <OrderStatusBadge status={o.status} /> },
              ]}
            />
          )}
        </DataState>
      </Card>
    </>
  );
}
