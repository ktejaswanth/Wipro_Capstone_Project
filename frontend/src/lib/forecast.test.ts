import { describe, expect, it } from 'vitest';
import { plan, type ForecastRow } from './forecast';

const row: ForecastRow = {
  productId: 1, sku: 'A', productName: 'A', categoryName: null, supplierId: 1,
  onHand: 100, unitsUsed: 150, observedDays: 30, dailyUsage: 5,
  reorderLevel: 20, reorderQuantity: 50, costPrice: 10,
};

describe('plan', () => {
  it('works out how long stock lasts and when to order', () => {
    expect(plan(row, 7)).toEqual({ daysOfCover: 20, orderInDays: 13, risk: 'soon', suggestedQuantity: 85 });
  });

  it('is critical when the stock runs out before a delivery could arrive', () => {
    const result = plan({ ...row, onHand: 20 }, 7);
    expect(result.risk).toBe('critical');
    expect(result.orderInDays).toBe(0);
    expect(result.suggestedQuantity).toBe(165);
  });

  it('suggests nothing while there is plenty', () => {
    expect(plan({ ...row, onHand: 500 }, 7)).toMatchObject({ risk: 'healthy', suggestedQuantity: 0 });
  });

  it('never suggests less than the usual order', () => {
    expect(plan({ ...row, onHand: 10, dailyUsage: 0.5 }, 7).suggestedQuantity).toBe(50);
  });

  it('reacts to a change in expected demand', () => {
    expect(plan(row, 7, 2)).toMatchObject({ daysOfCover: 10, risk: 'soon' });
    expect(plan(row, 7, 3).risk).toBe('critical');
  });

  it('orders a product at its reorder level today, even when it moves slowly', () => {
    expect(plan({ ...row, onHand: 20, dailyUsage: 0.1 }, 7)).toMatchObject(
      { risk: 'soon', orderInDays: 0, suggestedQuantity: 50 });
    expect(plan({ ...row, onHand: 0, dailyUsage: 0 }, 7)).toMatchObject(
      { daysOfCover: null, risk: 'soon', suggestedQuantity: 50 });
  });

  it('does not forecast a product that is not moving', () => {
    expect(plan({ ...row, dailyUsage: 0 })).toEqual(
      { daysOfCover: null, orderInDays: null, risk: 'idle', suggestedQuantity: 0 });
  });
});
