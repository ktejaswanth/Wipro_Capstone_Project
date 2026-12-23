import { useState } from 'react';
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Button, IconButton } from '../components/ui/Button';
import { Card, PageHeader } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataState, EmptyState } from '../components/ui/DataState';
import { FormModal } from '../components/ui/FormModal';
import type { Field } from '../components/ui/form';
import { api } from '../lib/api';
import { useCategories } from '../lib/queries';
import type { Category } from '../lib/types';

const fields: Field[] = [
  { name: 'name', label: 'Name', required: true, maxLength: 80, full: true },
  { name: 'description', label: 'Description', type: 'textarea', maxLength: 250, full: true },
  { name: 'color', label: 'Label colour', type: 'color', full: true },
];

export default function CategoriesPage() {
  const canEdit = useAuth().hasRole('ADMIN', 'MANAGER');
  const categories = useCategories();
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);

  return (
    <>
      <PageHeader title="Categories" description="Group products for filtering and reporting."
        actions={canEdit && <Button icon={Plus} onClick={() => setEditing('new')}>Add category</Button>} />
      <DataState query={categories} isEmpty={(list) => list.length === 0}
        empty={<Card><EmptyState icon={Tags} title="No categories yet" hint="Add one before creating products." /></Card>}>
        {(list) => (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((category) => (
              <Card key={category.id} className="overflow-hidden">
                <div className="h-1.5" style={{ background: category.color ?? 'var(--brand)' }} />
                <div className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-bold">{category.name}</h2>
                    {canEdit && (
                      <div className="-mt-2 flex">
                        <IconButton label={`Edit ${category.name}`} icon={Pencil} onClick={() => setEditing(category)} />
                        <IconButton label={`Delete ${category.name}`} icon={Trash2} onClick={() => setDeleting(category)} />
                      </div>
                    )}
                  </div>
                  <p className="mt-1 min-h-10 text-sm text-muted">{category.description || 'No description'}</p>
                  <p className="mt-3 text-xs font-semibold">
                    {category.productCount} {category.productCount === 1 ? 'product' : 'products'}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        )}
      </DataState>

      {editing && (
        <FormModal
          title={editing === 'new' ? 'Add category' : `Edit ${editing.name}`}
          fields={fields}
          initial={editing === 'new'
            ? { color: '#4f46e5' }
            : { name: editing.name, description: editing.description ?? '', color: editing.color ?? '#4f46e5' }}
          successMessage="Category saved"
          onClose={() => setEditing(null)}
          onSubmit={(body) =>
            api(editing === 'new' ? '/api/categories' : `/api/categories/${editing.id}`,
              { method: editing === 'new' ? 'POST' : 'PUT', body })
          }
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.name}?`}
          message="A category can only be deleted when no products use it."
          confirmLabel="Delete"
          danger
          successMessage="Category deleted"
          onClose={() => setDeleting(null)}
          onConfirm={() => api(`/api/categories/${deleting.id}`, { method: 'DELETE' })}
        />
      )}
    </>
  );
}
