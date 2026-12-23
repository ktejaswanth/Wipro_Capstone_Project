import { useState } from 'react';
import { Clock, Mail, MapPin, Pencil, Phone, Plus, Star, Trash2, Truck } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Badge, type Tone } from '../components/ui/Badge';
import { Button, IconButton } from '../components/ui/Button';
import { Card, PageHeader } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataState, EmptyState } from '../components/ui/DataState';
import { FormModal } from '../components/ui/FormModal';
import { SearchInput } from '../components/ui/Input';
import type { Field, Values } from '../components/ui/form';
import { api } from '../lib/api';
import { formatCompactMoney, titleCase } from '../lib/format';
import { useSuppliers } from '../lib/queries';
import type { Supplier, SupplierStatus } from '../lib/types';

const statusTones: Record<SupplierStatus, Tone> = { ACTIVE: 'good', ON_HOLD: 'warn', INACTIVE: 'neutral' };

const fields: Field[] = [
  { name: 'code', label: 'Supplier code', required: true, maxLength: 20 },
  { name: 'name', label: 'Company name', required: true, maxLength: 150 },
  { name: 'contactPerson', label: 'Contact person', maxLength: 100 },
  { name: 'email', label: 'Email', type: 'email', required: true },
  {
    name: 'phone', label: 'Phone', maxLength: 20,
    pattern: /^[+0-9 ()-]{7,20}$/, patternMessage: 'Enter a valid phone number',
  },
  { name: 'city', label: 'City', maxLength: 80 },
  { name: 'taxId', label: 'GSTIN', maxLength: 20 },
  { name: 'paymentTerms', label: 'Payment terms', maxLength: 60, placeholder: 'Net 30' },
  { name: 'leadTimeDays', label: 'Lead time (days)', type: 'number', min: 0, max: 365, required: true },
  {
    name: 'rating', label: 'Rating', type: 'select', required: true,
    options: [5, 4, 3, 2, 1].map((n) => ({ value: n, label: `${n} of 5` })),
  },
  {
    name: 'status', label: 'Status', type: 'select', required: true,
    options: (['ACTIVE', 'ON_HOLD', 'INACTIVE'] as const).map((s) => ({ value: s, label: titleCase(s) })),
  },
  { name: 'address', label: 'Address', type: 'textarea', maxLength: 250, full: true },
];

const toValues = (supplier: Supplier): Values =>
  Object.fromEntries(fields.map(({ name }) => [name, String(supplier[name as keyof Supplier] ?? '')]));

export default function SuppliersPage() {
  const { hasRole } = useAuth();
  const canEdit = hasRole('ADMIN', 'MANAGER');
  const suppliers = useSuppliers();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Supplier | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Supplier | null>(null);

  const matches = (s: Supplier) =>
    `${s.name} ${s.code} ${s.city ?? ''}`.toLowerCase().includes(search.trim().toLowerCase());

  return (
    <>
      <PageHeader title="Suppliers" description="Who you buy from, and how reliably they deliver."
        actions={
          <>
            <SearchInput placeholder="Search suppliers" value={search} onChange={(e) => setSearch(e.target.value)} />
            {canEdit && <Button icon={Plus} onClick={() => setEditing('new')}>Add supplier</Button>}
          </>
        } />
      <DataState query={suppliers} isEmpty={(list) => !list.some(matches)}
        empty={<Card><EmptyState icon={Truck} title="No suppliers found" /></Card>}>
        {(list) => (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {list.filter(matches).map((s) => (
              <Card key={s.id} className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate font-bold">{s.name}</h2>
                    <p className="text-xs text-muted">{s.code}{s.contactPerson && ` · ${s.contactPerson}`}</p>
                  </div>
                  <Badge tone={statusTones[s.status]}>{titleCase(s.status)}</Badge>
                </div>
                <div className="mt-2 flex gap-0.5" aria-label={`Rated ${s.rating} of 5`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className={`size-3.5 ${n <= s.rating ? 'fill-[#fbb315] text-[#fbb315]' : 'text-line'}`} />
                  ))}
                </div>
                <ul className="mt-3 space-y-1.5 text-xs text-muted">
                  <li className="flex items-center gap-2"><Mail className="size-3.5" />
                    <a href={`mailto:${s.email}`} className="truncate hover:text-brand">{s.email}</a></li>
                  <li className="flex items-center gap-2"><Phone className="size-3.5" />{s.phone || '—'}</li>
                  <li className="flex items-center gap-2"><MapPin className="size-3.5" />{s.city || '—'}</li>
                  <li className="flex items-center gap-2"><Clock className="size-3.5" />
                    {s.leadTimeDays} day lead time{s.paymentTerms && ` · ${s.paymentTerms}`}</li>
                </ul>
                <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-surface-2 p-3 text-center">
                  {[
                    ['Deliveries', s.deliveredOrders],
                    ['On time', s.onTimeRate === null ? '—' : `${s.onTimeRate}%`],
                    ['Value', formatCompactMoney(s.deliveredValue)],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-[11px] text-muted">{label}</dt>
                      <dd className="text-sm font-bold">{value}</dd>
                    </div>
                  ))}
                </dl>
                {canEdit && (
                  <div className="mt-3 flex justify-end gap-1">
                    <Button variant="ghost" size="sm" icon={Pencil} onClick={() => setEditing(s)}>Edit</Button>
                    {hasRole('ADMIN') && s.deliveredOrders === 0 && (
                      <IconButton label={`Delete ${s.name}`} icon={Trash2} onClick={() => setDeleting(s)} />
                    )}
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </DataState>

      {editing && (
        <FormModal
          side
          title={editing === 'new' ? 'Add supplier' : `Edit ${editing.name}`}
          fields={fields}
          initial={editing === 'new' ? { status: 'ACTIVE', rating: '3', leadTimeDays: '7' } : toValues(editing)}
          successMessage="Supplier saved"
          onClose={() => setEditing(null)}
          onSubmit={(values) =>
            api(editing === 'new' ? '/api/suppliers' : `/api/suppliers/${editing.id}`, {
              method: editing === 'new' ? 'POST' : 'PUT',
              body: { ...values, leadTimeDays: Number(values.leadTimeDays), rating: Number(values.rating) },
            })
          }
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.name}?`}
          message="This removes the supplier permanently."
          confirmLabel="Delete"
          danger
          successMessage="Supplier deleted"
          onClose={() => setDeleting(null)}
          onConfirm={() => api(`/api/suppliers/${deleting.id}`, { method: 'DELETE' })}
        />
      )}
    </>
  );
}
