import { describe, expect, it } from 'vitest';
import { parseCsv, toCsv } from './csv';

describe('csv', () => {
  it('round trips commas and quotes', () => {
    const text = toCsv(['sku', 'name'], [['A-1', 'Tape, 48mm "clear"']]);

    expect(parseCsv(text)).toEqual([{ sku: 'A-1', name: 'Tape, 48mm "clear"' }]);
  });

  it('neutralises spreadsheet formulas', () => {
    expect(toCsv(['note'], [['=HYPERLINK("x")']])).toContain("'=HYPERLINK");
  });

  it('keeps negative numbers as numbers', () => {
    expect(toCsv(['qty'], [[-5]])).toBe('qty\r\n-5');
  });

  it('ignores blank lines', () => {
    expect(parseCsv('a,b\n1,2\n\n')).toEqual([{ a: '1', b: '2' }]);
  });
});
