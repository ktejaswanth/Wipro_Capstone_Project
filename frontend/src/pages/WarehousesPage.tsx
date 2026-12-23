import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Pencil, Plus, User, Warehouse as WarehouseIcon, X } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Meter } from '../components/charts/Meter';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, PageHeader } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataState, EmptyState } from '../components/ui/DataState';
import { FormModal } from '../components/ui/FormModal';
import type { Field } from '../components/ui/form';
import { api } from '../lib/api';
import { formatCompactMoney, formatNumber, titleCase } from '../lib/format';
import { useWarehouses } from '../lib/queries';
import type { Valuation, Warehouse, Zone } from '../lib/types';

const warehouseFields: Field[] = [
  { name: 'code', label: 'Code', required: true, maxLength: 20 },
  { name: 'name', label: 'Name', required: true, maxLength: 100 },
  { name: 'city', label: 'City', required: true, maxLength: 80 },
  { name: 'managerName', label: 'Manager', maxLength: 100 },
  { name: 'capacity', label: 'Capacity (units)', type: 'number', min: 1, required: true },
  {
    name: 'active', label: 'Status', type: 'select', required: true,
    options: [{ value: 'true', label: 'Accepting stock' }, { value: 'false', label: 'Closed' }],
  },
  { name: 'address', label: 'Address', type: 'textarea', maxLength: 250, full: true },
];

const zoneFields: Field[] = [
  { name: 'code', label: 'Zone code', required: true, maxLength: 20 },
  { name: 'name', label: 'Name', required: true, maxLength: 80 },
  {
    name: 'type', label: 'Type', type: 'select', required: true,
    options: ['RECEIVING', 'STORAGE', 'PICKING', 'COLD_STORAGE', 'DISPATCH'].map((t) => ({ value: t, label: titleCase(t) })),
  },
  { name: 'capacity', label: 'Capacity (units)', type: 'number', min: 1, required: true },
];

export default function WarehousesPage() {
  const { hasRole } = useAuth();
  const canEdit = hasRole('ADMIN', 'MANAGER');
  const warehouses = useWarehouses();
  const valuation = useQuery({
    queryKey: ['reports', 'valuation'],
    queryFn: () => api<Valuation>('/api/inventory/reports/valuation'),
  });
  const [editing, setEditing] = useState<Warehouse | 'new' | null>(null);
  const [zoneFor, setZoneFor] = useState<Warehouse | null>(null);
  const [removing, setRemoving] = useState<{ warehouse: Warehouse; zone: Zone } | null>(null);

  return (
    <>
      <PageHeader title="Warehouses" description="Sites, their zones and how full they are."
        actions={hasRole('ADMIN') && <Button icon={Plus} onClick={() => setEditing('new')}>Add warehouse</Button>} />
      <DataState query={warehouses} isEmpty={(list) => list.length === 0}
        empty={<Card><EmptyState icon={WarehouseIcon} title="No warehouses yet" /></Card>}>
        {(list) => (
          <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {list.map((w) => {
              const stats = valuation.data?.byWarehouse.find((row) => row.warehouseId === w.id);
              return (
                <Card key={w.id} className="flex flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-bold">{w.name}</h2>
                      <p className="text-xs text-muted">{w.code}</p>
                    </div>
                    <Badge tone={w.active ? 'good' : 'neutral'}>{w.active ? 'Open' : 'Closed'}</Badge>
                  </div>
                  <p className="mt-3 flex items-center gap-2 text-xs text-muted"><MapPin className="size-3.5" />{w.address || w.city}</p>
                  <p className="mt-1 flex items-center gap-2 text-xs text-muted"><User className="size-3.5" />{w.managerName || 'No manager assigned'}</p>

                  <div className="my-4">
                    <Meter label="Space used" used={stats?.units ?? 0} capacity={w.capacity} />
                  </div>
                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-surface-2 p-3 text-center">
                    <div>
                      <p className="text-[11px] text-muted">Products</p>
                      <p className="text-sm font-bold">{formatNumber(stats?.products ?? 0)}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-muted">Stock value</p>
                      <p className="text-sm font-bold">{formatCompactMoney(stats?.value ?? 0)}</p>
                    </div>
                  </div>

                  <p className="mb-2 mt-4 text-xs font-bold">Zones</p>
                  <ul className="flex-1 space-y-1">
                    {w.zones.map((zone) => (
                      <li key={zone.id} className="flex items-center gap-2 rounded-lg border border-line px-2.5 py-1.5 text-xs">
                        <span className="font-bold">{zone.code}</span>
                        <span className="truncate text-muted">{zone.name} · {titleCase(zone.type)}</span>
                        <span className="ml-auto tabular-nums">{formatNumber(zone.capacity)}</span>
                        {canEdit && (
                          <button type="button" aria-label={`Remove zone ${zone.code}`} className="text-muted hover:text-bad"
                            onClick={() => setRemoving({ warehouse: w, zone })}>
                            <X className="size-3.5" />
                          </button>
                        )}
                      </li>
                    ))}
                    {w.zones.length === 0 && <li className="text-xs text-muted">No zones defined</li>}
                  </ul>

                  <div className="mt-4 flex flex-wrap justify-end gap-1">
                    <Link to={`/inventory?warehouse=${w.id}`} className="mr-auto self-center text-xs font-bold text-brand hover:underline">
                      View stock
                    </Link>
                    {canEdit && (
                      <>
                        <Button variant="ghost" size="sm" icon={Plus} onClick={() => setZoneFor(w)}>Zone</Button>
                        <Button variant="ghost" size="sm" icon={Pencil} onClick={() => setEditing(w)}>Edit</Button>
                      </>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </DataState>

      {editing && (
        <FormModal
          title={editing === 'new' ? 'Add warehouse' : `Edit ${editing.name}`}
          fields={warehouseFields}
          initial={editing === 'new' ? { active: 'true' } : {
            code: editing.code, name: editing.name, city: editing.city, managerName: editing.managerName ?? '',
            capacity: String(editing.capacity), active: String(editing.active), address: editing.address ?? '',
          }}
          successMessage="Warehouse saved"
          onClose={() => setEditing(null)}
          onSubmit={(values) =>
            api(editing === 'new' ? '/api/warehouses' : `/api/warehouses/${editing.id}`, {
              method: editing === 'new' ? 'POST' : 'PUT',
              body: { ...values, capacity: Number(values.capacity), active: values.active === 'true' },
            })
          }
        />
      )}
      {zoneFor && (
        <FormModal
          title={`Add a zone to ${zoneFor.name}`}
          description={`${formatNumber(zoneFor.capacity - zoneFor.zones.reduce((sum, z) => sum + z.capacity, 0))} units of capacity are unassigned`}
          fields={zoneFields}
          successMessage="Zone added"
          onClose={() => setZoneFor(null)}
          onSubmit={(values) =>
            api(`/api/warehouses/${zoneFor.id}/zones`, {
              method: 'POST', body: { ...values, capacity: Number(values.capacity) },
            })
          }
        />
      )}
      {removing && (
        <ConfirmDialog
          title={`Remove zone ${removing.zone.code}?`}
          message={`Its capacity becomes unassigned in ${removing.warehouse.name}.`}
          confirmLabel="Remove"
          danger
          successMessage="Zone removed"
          onClose={() => setRemoving(null)}
          onConfirm={() => api(`/api/warehouses/${removing.warehouse.id}/zones/${removing.zone.id}`, { method: 'DELETE' })}
        />
      )}
    </>
  );
}
