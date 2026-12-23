import { useEffect, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CornerDownLeft, Package, Search, type LucideIcon } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { api } from '../../lib/api';
import { cn } from '../../lib/cn';
import type { Page, Product } from '../../lib/types';
import { navigation } from './nav';

interface Result {
  key: string;
  label: string;
  detail: string;
  to: string;
  icon: LucideIcon;
}

/** Ctrl+K: jump to any screen or find a product by name, SKU or barcode. */
export function CommandPalette({ onClose }: { onClose: () => void }) {
  const [term, setTerm] = useState('');
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const { hasRole } = useAuth();

  const products = useQuery({
    queryKey: ['products', 'palette', term],
    queryFn: () => api<Page<Product>>('/api/products', { params: { search: term, size: 6 } }),
    enabled: term.trim().length > 1,
  });

  const pages: Result[] = navigation
    .flatMap((group) => group.items.map((item) => ({ ...item, group: group.heading })))
    .filter((item) => (!item.roles || hasRole(...item.roles)) && item.label.toLowerCase().includes(term.toLowerCase()))
    .map((item) => ({ key: item.to, label: item.label, detail: item.group, to: item.to, icon: item.icon }));

  const found: Result[] = (term.trim().length > 1 ? products.data?.content ?? [] : []).map((product) => ({
    key: `product-${product.id}`,
    label: product.name,
    detail: product.sku,
    to: `/products?search=${encodeURIComponent(product.sku)}`,
    icon: Package,
  }));

  const results = [...found, ...pages];
  useEffect(() => setActive(0), [term]);

  const go = (result?: Result) => {
    if (!result) return;
    navigate(result.to);
    onClose();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') onClose();
    else if (event.key === 'Enter') go(results[active]);
    else if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((index) => Math.min(index + 1, results.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    }
  };

  return createPortal(
    <div className="animate-fade fixed inset-0 z-50 bg-black/45 p-4 pt-[12vh] backdrop-blur-[2px]" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        onMouseDown={(event) => event.stopPropagation()}
        className="animate-rise mx-auto max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-card"
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-4 text-muted" />
          <input
            autoFocus
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search screens and products…"
            aria-label="Search screens and products"
            className="h-13 w-full bg-transparent text-sm focus:outline-none"
          />
        </div>
        <ul className="max-h-80 overflow-y-auto p-2">
          {results.map((result, index) => (
            <li key={result.key}>
              <button
                type="button"
                onMouseEnter={() => setActive(index)}
                onClick={() => go(result)}
                className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm',
                  index === active && 'bg-brand-soft')}
              >
                <result.icon className="size-4 text-muted" />
                <span className="font-semibold">{result.label}</span>
                <span className="text-xs text-muted">{result.detail}</span>
                {index === active && <CornerDownLeft className="ml-auto size-3.5 text-muted" />}
              </button>
            </li>
          ))}
          {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">No matches</li>}
        </ul>
      </div>
    </div>,
    document.body,
  );
}
