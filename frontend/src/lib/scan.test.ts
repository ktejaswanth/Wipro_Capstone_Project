import { describe, expect, it } from 'vitest';
import { findByCode } from './scan';

const products = [
  { sku: 'EL-1001', barcode: '8901234567890' },
  { sku: 'TL-2001', barcode: null },
];

describe('findByCode', () => {
  it('matches a barcode or a SKU', () => {
    expect(findByCode(products, '8901234567890')?.sku).toBe('EL-1001');
    expect(findByCode(products, ' tl-2001 ')?.sku).toBe('TL-2001');
  });

  it('does not match part of a code or an empty one', () => {
    expect(findByCode(products, 'EL-10')).toBeUndefined();
    expect(findByCode(products, '  ')).toBeUndefined();
  });
});
