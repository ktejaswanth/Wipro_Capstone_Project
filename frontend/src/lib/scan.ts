import type { Product } from './types';

/** A scanned or typed code may be a barcode or a SKU, in any letter case. */
export function findByCode<T extends Pick<Product, 'sku' | 'barcode'>>(products: T[], code: string): T | undefined {
  const wanted = code.trim().toLowerCase();
  if (!wanted) return undefined;
  return products.find((p) => p.barcode?.toLowerCase() === wanted) ?? products.find((p) => p.sku.toLowerCase() === wanted);
}
