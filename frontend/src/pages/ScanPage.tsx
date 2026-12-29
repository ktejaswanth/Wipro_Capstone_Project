import { useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDownToLine, ArrowUpFromLine, Check, Minus, Plus, ScanBarcode } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '../components/ui/Badge';
import { Button, IconButton } from '../components/ui/Button';
import { Card, CardHeader, PageHeader } from '../components/ui/Card';
import { EmptyState } from '../components/ui/DataState';
import { controlClass } from '../components/ui/Input';
import { api } from '../lib/api';
import { cn } from '../lib/cn';
import { formatNumber } from '../lib/format';
import { useProductLookup, useWarehouses } from '../lib/queries';
import { findByCode } from '../lib/scan';
import type { Product, StockRow } from '../lib/types';

type Mode = 'inward' | 'outward';

const modes = [
  { value: 'inward', label: 'Receive', hint: 'Goods coming in', icon: ArrowDownToLine },
  { value: 'outward', label: 'Dispatch', hint: 'Goods going out', icon: ArrowUpFromLine },
] as const;

const WAREHOUSE_KEY = 'stockpilot.scan.warehouse';

interface Entry {
  id: number;
  mode: Mode;
  name: string;
  quantity: number;
  onHand: number;
}

export default function ScanPage() {
  const queryClient = useQueryClient();
  const products = useProductLookup();
  const warehouses = useWarehouses();
  const open = (warehouses.data ?? []).filter((w) => w.active);

  const [mode, setMode] = useState<Mode>('inward');
  const [saved, setSaved] = useState(() => localStorage.getItem(WAREHOUSE_KEY) ?? '');
  const warehouseId = open.some((w) => String(w.id) === saved) ? saved : String(open[0]?.id ?? '');
  const [code, setCode] = useState('');
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [problem, setProblem] = useState('');
  const [log, setLog] = useState<Entry[]>([]);
  const input = useRef<HTMLInputElement>(null);

  const stock = useQuery({
    queryKey: ['stock', 'scan', warehouseId],
    queryFn: () => api<StockRow[]>('/api/inventory/stock', { params: { warehouseId } }),
    enabled: !!warehouseId,
  });
  const onHand = stock.data?.find((row) => row.productId === product?.id)?.quantity ?? 0;
  const short = mode === 'outward' && quantity > onHand;

  /** Scanning the same item again counts one more, as it would on a real bench. */
  const scan = (value: string) => {
    const found = findByCode(products.data ?? [], value);
    setCode('');
    if (!found) {
      setProblem(`No product has the code "${value.trim()}"`);
      return;
    }
    setProblem('');
    setQuantity(found.id === product?.id ? quantity + 1 : 1);
    setProduct(found);
    input.current?.focus();
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (code.trim()) scan(code);
  };

  const record = useMutation({
    mutationFn: () => api<StockRow>(`/api/inventory/${mode}`, {
      method: 'POST',
      body: { productId: product!.id, warehouseId: Number(warehouseId), quantity, reason: 'Scan desk' },
    }),
    onSuccess: (row) => {
      const done = mode === 'inward' ? 'Received' : 'Dispatched';
      toast.success(`${done} ${quantity} × ${product!.name}`);
      setLog((entries) => [{ id: Date.now(), mode, name: product!.name, quantity, onHand: row.quantity }, ...entries]);
      setProduct(null);
      setQuantity(1);
      void queryClient.invalidateQueries();
      input.current?.focus();
    },
    onError: (error) => setProblem(error.message),
  });

  return (
    <>
      <PageHeader title="Scan desk" description="Scan a barcode or type a SKU, check the count, and confirm." />

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Card className="p-5">
            <div className="grid grid-cols-2 gap-3">
              {modes.map(({ value, label, hint, icon: Icon }) => (
                <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)}
                  className={cn('flex items-center gap-3 rounded-xl border-2 p-4 text-left transition',
                    mode === value ? 'border-brand bg-brand-soft' : 'border-line hover:border-brand/40')}>
                  <span className={cn('flex size-10 items-center justify-center rounded-lg',
                    mode === value ? 'bg-brand text-on-brand' : 'bg-surface-2 text-muted')}>
                    <Icon className="size-5" />
                  </span>
                  <span>
                    <span className="block text-sm font-extrabold">{label}</span>
                    <span className="block text-xs text-muted">{hint}</span>
                  </span>
                </button>
              ))}
            </div>

            <label className="mt-4 block text-xs font-semibold">
              Warehouse
              <select className={`${controlClass} mt-1.5 font-normal`} value={warehouseId}
                onChange={(e) => {
                  setSaved(e.target.value);
                  localStorage.setItem(WAREHOUSE_KEY, e.target.value);
                }}>
                {open.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </label>

            <form onSubmit={onSubmit} className="mt-4 flex gap-2">
              <div className="relative flex-1">
                <ScanBarcode className="pointer-events-none absolute left-3 top-3.5 size-5 text-muted" />
                <input ref={input} autoFocus value={code} onChange={(e) => setCode(e.target.value)}
                  aria-label="Barcode or SKU" placeholder="Scan or type a code, then press Enter"
                  className={`${controlClass} h-12 pl-11`} />
              </div>
              <Button type="submit" size="lg" variant="secondary" disabled={!code.trim()}>Find</Button>
            </form>
            {problem && <p className="mt-3 rounded-xl bg-bad-soft px-3 py-2 text-sm text-bad" role="alert">{problem}</p>}

            {!!products.data?.length && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                No scanner? Try
                {products.data.slice(0, 5).map((p) => (
                  <button key={p.id} type="button" onClick={() => scan(p.sku)} title={p.name}
                    className="rounded-lg border border-line px-2 py-1 font-bold hover:border-brand hover:text-brand">
                    {p.sku}
                  </button>
                ))}
              </div>
            )}
          </Card>

          {product && (
            <Card className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold">{product.name}</h2>
                  <p className="text-xs text-muted">{product.sku}{product.barcode && ` · ${product.barcode}`} · {product.categoryName}</p>
                </div>
                <Badge tone={onHand === 0 ? 'bad' : 'neutral'}>{formatNumber(onHand)} on hand here</Badge>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1 rounded-xl border border-line p-1">
                  <IconButton label="One fewer" icon={Minus} disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)}
                    className="disabled:opacity-30" />
                  <input type="number" min={1} aria-label="Quantity" value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Math.floor(Number(e.target.value)) || 1))}
                    className="w-20 bg-transparent text-center text-xl font-extrabold focus:outline-none" />
                  <IconButton label="One more" icon={Plus} onClick={() => setQuantity(quantity + 1)} />
                </div>
                <Button size="lg" icon={Check} loading={record.isPending} disabled={short || !warehouseId}
                  onClick={() => record.mutate()} className="flex-1">
                  {mode === 'inward' ? 'Receive' : 'Dispatch'} {quantity}
                </Button>
              </div>
              {short && <p className="mt-3 text-sm text-bad">Only {formatNumber(onHand)} in this warehouse.</p>}
            </Card>
          )}
        </div>

        <Card className="h-fit">
          <CardHeader title="This session" subtitle="What you have recorded since opening this screen" />
          {log.length === 0 ? <EmptyState icon={ScanBarcode} title="Nothing scanned yet" /> : (
            <ul className="p-3">
              {log.map((entry) => (
                <li key={entry.id} className="flex items-center gap-3 px-2 py-2">
                  <Badge tone={entry.mode === 'inward' ? 'good' : 'info'}>
                    {entry.mode === 'inward' ? '+' : '−'}{entry.quantity}
                  </Badge>
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{entry.name}</span>
                  <span className="text-xs text-muted">now {formatNumber(entry.onHand)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
