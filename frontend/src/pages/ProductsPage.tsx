import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, Download, FileUp, Package, Pencil, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../auth/AuthContext';
import { Badge } from '../components/ui/Badge';
import { Button, IconButton } from '../components/ui/Button';
import { Card, PageHeader } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataState, EmptyState } from '../components/ui/DataState';
import { FormModal } from '../components/ui/FormModal';
import { SearchInput, Select, Toolbar } from '../components/ui/Input';
import { Pagination, Table, type Column } from '../components/ui/Table';
import type { Field, Values } from '../components/ui/form';
import { api } from '../lib/api';
import { downloadCsv, parseCsv } from '../lib/csv';
import { formatNumber, formatPrice } from '../lib/format';
import { useCategories, useSuppliers } from '../lib/queries';
import type { Category, Page, Product, Supplier } from '../lib/types';

const csvHeaders = [
  'sku', 'name', 'category', 'supplierCode', 'unit', 'costPrice', 'sellingPrice', 'reorderLevel', 'reorderQuantity',
];

function productFields(categories: Category[], suppliers: Supplier[]): Field[] {
  return [
    {
      name: 'sku', label: 'SKU', required: true, maxLength: 40,
      pattern: /^[A-Za-z0-9._-]+$/, patternMessage: 'Use letters, numbers, dot, dash or underscore',
    },
    { name: 'name', label: 'Name', required: true, maxLength: 150 },
    {
      name: 'categoryId', label: 'Category', type: 'select', required: true,
      options: categories.map((c) => ({ value: c.id, label: c.name })),
    },
    {
      name: 'supplierId', label: 'Preferred supplier', type: 'select',
      options: suppliers.map((s) => ({ value: s.id, label: s.name })),
    },
    { name: 'unit', label: 'Unit', required: true, maxLength: 20, placeholder: 'pcs, box, roll' },
    { name: 'barcode', label: 'Barcode', maxLength: 40 },
    { name: 'costPrice', label: 'Cost price (₹)', type: 'number', step: 0.01, min: 0, required: true },
    { name: 'sellingPrice', label: 'Selling price (₹)', type: 'number', step: 0.01, min: 0, required: true },
    {
      name: 'reorderLevel', label: 'Reorder level', type: 'number', min: 0, required: true,
      hint: 'Alert when total stock reaches this',
    },
    { name: 'reorderQuantity', label: 'Reorder quantity', type: 'number', min: 1, required: true },
    { name: 'description', label: 'Description', type: 'textarea', maxLength: 500, full: true },
  ];
}

const toValues = (p: Product): Values => ({
  sku: p.sku,
  name: p.name,
  categoryId: String(p.categoryId),
  supplierId: p.supplierId ? String(p.supplierId) : '',
  unit: p.unit,
  barcode: p.barcode ?? '',
  costPrice: String(p.costPrice),
  sellingPrice: String(p.sellingPrice),
  reorderLevel: String(p.reorderLevel),
  reorderQuantity: String(p.reorderQuantity),
  description: p.description ?? '',
});

const toRequest = (v: Values, active: boolean) => ({
  sku: v.sku,
  name: v.name,
  categoryId: Number(v.categoryId),
  supplierId: v.supplierId ? Number(v.supplierId) : null,
  unit: v.unit,
  barcode: v.barcode || null,
  costPrice: Number(v.costPrice),
  sellingPrice: Number(v.sellingPrice),
  reorderLevel: Number(v.reorderLevel),
  reorderQuantity: Number(v.reorderQuantity),
  description: v.description || null,
  active,
});

export default function ProductsPage() {
  const canEdit = useAuth().hasRole('ADMIN', 'MANAGER');
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const search = params.get('search') ?? '';
  const [term, setTerm] = useState(search);
  const [categoryId, setCategoryId] = useState('');
  const [active, setActive] = useState('true');
  const [sort, setSort] = useState('name');
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [archiving, setArchiving] = useState<Product | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const categories = useCategories();
  const suppliers = useSuppliers();

  // The command palette changes the address while this page is already open.
  useEffect(() => setTerm(search), [search]);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (term !== search) setParams(term ? { search: term } : {}, { replace: true });
    }, 300);
    return () => clearTimeout(timer);
  }, [term, search, setParams]);
  useEffect(() => setPage(0), [search, categoryId, active, sort]);

  const filters = {
    search, categoryId, active, sort: sort.replace('-', ''), descending: sort.startsWith('-'),
  };
  const products = useQuery({
    queryKey: ['products', filters, page],
    queryFn: () => api<Page<Product>>('/api/products', { params: { ...filters, page, size: 12 } }),
    placeholderData: keepPreviousData,
  });

  const importFile = useMutation({
    meta: { toastError: true },
    mutationFn: async (file: File) => {
      const rows = parseCsv(await file.text());
      if (!rows.length) throw new Error('The file has no rows');
      const requests = rows.map((row, index) => {
        const category = categories.data?.find((c) => c.name.toLowerCase() === row.category?.toLowerCase());
        if (!category) throw new Error(`Row ${index + 2}: unknown category "${row.category ?? ''}"`);
        const supplier = suppliers.data?.find((s) => s.code.toLowerCase() === row.supplierCode?.toLowerCase());
        return toRequest({ ...row, categoryId: String(category.id), supplierId: supplier ? String(supplier.id) : '' }, true);
      });
      return api<{ created: number; skipped: string[] }>('/api/products/import', {
        method: 'POST', body: { products: requests },
      });
    },
    onSuccess: ({ created, skipped }) => {
      toast.success(`${created} ${created === 1 ? 'product' : 'products'} imported`, {
        description: skipped.length ? `Already present: ${skipped.join(', ')}` : undefined,
      });
      void queryClient.invalidateQueries();
    },
  });

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) importFile.mutate(file);
    event.target.value = '';
  };

  const exportAll = async () => {
    try {
      const all: Product[] = [];
      for (let next = 0; ; next++) {
        const result = await api<Page<Product>>('/api/products', { params: { ...filters, page: next, size: 100 } });
        all.push(...result.content);
        if (next >= result.totalPages - 1) break;
      }
      downloadCsv('products.csv', csvHeaders, all.map((p) => [
        p.sku, p.name, p.categoryName, suppliers.data?.find((s) => s.id === p.supplierId)?.code, p.unit,
        p.costPrice, p.sellingPrice, p.reorderLevel, p.reorderQuantity,
      ]));
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  const columns: Column<Product>[] = [
    {
      header: 'Product',
      cell: (p) => (
        <div className="min-w-44">
          <p className="font-bold">{p.name}</p>
          <p className="text-xs text-muted">{p.sku}{p.barcode && ` · ${p.barcode}`}</p>
        </div>
      ),
    },
    {
      header: 'Category',
      cell: (p) => (
        <span className="flex items-center gap-2 whitespace-nowrap">
          <span className="size-2.5 rounded-full" style={{ background: p.categoryColor ?? 'var(--muted)' }} />
          {p.categoryName}
        </span>
      ),
    },
    { header: 'Cost', align: 'right', className: 'hidden 2xl:table-cell', cell: (p) => formatPrice(p.costPrice) },
    { header: 'Price', align: 'right', cell: (p) => formatPrice(p.sellingPrice) },
    {
      header: 'Margin',
      className: 'hidden 2xl:table-cell',
      align: 'right',
      cell: (p) => (p.sellingPrice ? `${Math.round(((p.sellingPrice - p.costPrice) / p.sellingPrice) * 100)}%` : '—'),
    },
    { header: 'Reorder at', align: 'right', className: 'hidden whitespace-nowrap xl:table-cell', cell: (p) => `${formatNumber(p.reorderLevel)} ${p.unit}` },
    { header: 'Status', cell: (p) => <Badge tone={p.active ? 'good' : 'neutral'}>{p.active ? 'Active' : 'Archived'}</Badge> },
  ];
  if (canEdit) {
    columns.push({
      header: '',
      align: 'right',
      cell: (p) => (
        <div className="flex justify-end">
          <IconButton label={`Edit ${p.name}`} icon={Pencil} onClick={() => setEditing(p)} />
          {p.active && <IconButton label={`Archive ${p.name}`} icon={Archive} onClick={() => setArchiving(p)} />}
        </div>
      ),
    });
  }

  return (
    <>
      <PageHeader
        title="Products"
        description="The catalogue shared by every warehouse."
        actions={
          <>
            <Button variant="secondary" icon={Download} onClick={() => void exportAll()}>Export</Button>
            {canEdit && (
              <>
                <input ref={fileInput} type="file" accept=".csv" hidden onChange={onFile} />
                <Button variant="secondary" icon={FileUp} loading={importFile.isPending}
                  title={`CSV columns: ${csvHeaders.join(', ')}`} onClick={() => fileInput.current?.click()}>
                  Import CSV
                </Button>
                <Button icon={Plus} onClick={() => setEditing('new')}>Add product</Button>
              </>
            )}
          </>
        }
      />
      <Card>
        <Toolbar>
          <SearchInput placeholder="Search name, SKU or barcode" value={term} onChange={(e) => setTerm(e.target.value)} />
          <Select aria-label="Category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">All categories</option>
            {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Select aria-label="Status" value={active} onChange={(e) => setActive(e.target.value)}>
            <option value="true">Active</option>
            <option value="false">Archived</option>
            <option value="">All statuses</option>
          </Select>
          <Select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="name">Name A–Z</option>
            <option value="sku">SKU</option>
            <option value="-sellingPrice">Highest price</option>
            <option value="sellingPrice">Lowest price</option>
            <option value="-updatedAt">Recently changed</option>
          </Select>
        </Toolbar>
        <DataState query={products} isEmpty={(result) => result.content.length === 0}
          empty={<EmptyState icon={Package} title="No products match" hint="Change the filters or add a product." />}>
          {(result) => (
            <>
              <Table columns={columns} rows={result.content} rowKey={(p) => p.id} />
              <Pagination page={result.page} totalPages={result.totalPages} totalElements={result.totalElements}
                onChange={setPage} />
            </>
          )}
        </DataState>
      </Card>

      {editing && (
        <FormModal
          side
          title={editing === 'new' ? 'Add product' : `Edit ${editing.name}`}
          fields={productFields(categories.data ?? [], suppliers.data ?? [])}
          initial={editing === 'new' ? { unit: 'pcs', reorderLevel: '10', reorderQuantity: '50' } : toValues(editing)}
          successMessage="Product saved"
          onClose={() => setEditing(null)}
          onSubmit={(values) =>
            editing === 'new'
              ? api('/api/products', { method: 'POST', body: toRequest(values, true) })
              : api(`/api/products/${editing.id}`, { method: 'PUT', body: toRequest(values, editing.active) })
          }
        />
      )}
      {archiving && (
        <ConfirmDialog
          title={`Archive ${archiving.name}?`}
          message="It can no longer be moved or ordered. Stock history is kept."
          confirmLabel="Archive"
          danger
          successMessage="Product archived"
          onClose={() => setArchiving(null)}
          onConfirm={() => api(`/api/products/${archiving.id}`, { method: 'DELETE' })}
        />
      )}
    </>
  );
}
