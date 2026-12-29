/** Turns a product's rate of use into how long it will last and what to do about it. */

export interface ForecastRow {
  productId: number;
  sku: string;
  productName: string;
  categoryName: string | null;
  supplierId: number | null;
  onHand: number;
  unitsUsed: number;
  observedDays: number;
  dailyUsage: number;
  reorderLevel: number;
  reorderQuantity: number;
  costPrice: number | null;
}

export type Risk = 'critical' | 'soon' | 'healthy' | 'idle';

export interface Plan {
  /** Days the stock will last, or null when nothing is being used. */
  daysOfCover: number | null;
  /** Days left before an order must be placed. Zero means today. */
  orderInDays: number | null;
  risk: Risk;
  suggestedQuantity: number;
}

/** Used when a product has no supplier to take a lead time from. */
export const DEFAULT_LEAD_DAYS = 7;
/** Orders falling due within this many days are worth raising now. */
const WARNING_DAYS = 14;
/** A new order should last this long after it arrives. */
const RESTOCK_DAYS = 30;

/**
 * A product at or below its reorder level is always worth ordering today, however slowly it moves,
 * so that the planner never disagrees with the low stock alerts.
 */
export function plan(row: ForecastRow, leadTimeDays = DEFAULT_LEAD_DAYS, demand = 1): Plan {
  const daily = row.dailyUsage * demand;
  const low = row.reorderLevel > 0 && row.onHand <= row.reorderLevel;
  if (daily <= 0) {
    return low
      ? { daysOfCover: null, orderInDays: 0, risk: 'soon', suggestedQuantity: Math.max(row.reorderQuantity, 1) }
      : { daysOfCover: null, orderInDays: null, risk: 'idle', suggestedQuantity: 0 };
  }

  const cover = row.onHand / daily;
  const slack = cover - leadTimeDays;
  const risk: Risk = slack <= 0 ? 'critical' : low || slack <= WARNING_DAYS ? 'soon' : 'healthy';
  const needed = Math.ceil(daily * (leadTimeDays + RESTOCK_DAYS) - row.onHand);
  return {
    daysOfCover: Math.floor(cover),
    orderInDays: low ? 0 : Math.max(Math.floor(slack), 0),
    risk,
    suggestedQuantity: risk === 'healthy' ? 0 : Math.max(needed, row.reorderQuantity, 1),
  };
}
