import { describe, expect, it } from 'vitest';
import { validate, type Field } from './form';

const fields: Field[] = [
  { name: 'email', label: 'Email', type: 'email', required: true },
  { name: 'quantity', label: 'Quantity', type: 'number', min: 1 },
];

describe('validate', () => {
  it('requires mandatory fields', () => {
    expect(validate(fields, {})).toEqual({ email: 'Email is required' });
  });

  it('checks email shape and number limits', () => {
    expect(validate(fields, { email: 'nope', quantity: '0' })).toEqual({
      email: 'Enter a valid email address',
      quantity: 'Must be at least 1',
    });
  });

  it('rejects fractions where a whole number is expected', () => {
    expect(validate(fields, { email: 'a@b.co', quantity: '1.5' })).toEqual({ quantity: 'Enter a whole number' });
  });

  it('accepts valid input', () => {
    expect(validate(fields, { email: 'a@b.co', quantity: '3' })).toEqual({});
  });
});
