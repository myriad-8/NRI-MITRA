import type { PriceRule, PriceTable, ServiceKey } from '../types/booking';

export const DEFAULT_PRICES: PriceTable = {
  land: { base: 599, inc: 2, extra: 249 },
  gov: { base: 499, inc: 2, extra: 199 },
  med: { base: 699, inc: 3, extra: 199 },
  visa: { base: 799, inc: 4, extra: 199 },
  spec: { base: 599, inc: 2, extra: 249 },
};

export const SERVICE_KEYS: ServiceKey[] = ['land', 'gov', 'med', 'visa', 'spec'];

export function clampHours(hours: number): number {
  if (!Number.isFinite(hours)) return 1;
  return Math.min(8, Math.max(1, Math.round(hours)));
}

export interface PriceBreakdown {
  base: number;
  includedHours: number;
  billedHours: number;
  extraHours: number;
  extraRate: number;
  extraCost: number;
  subtotal: number;
  urgentSurcharge: number;
  total: number;
}

export function calculateBookingPrice(
  rule: PriceRule,
  hours: number,
  urgent: boolean,
): PriceBreakdown {
  const billedHours = clampHours(hours);
  const extraHours = Math.max(0, billedHours - rule.inc);
  const extraCost = extraHours * rule.extra;
  const subtotal = rule.base + extraCost;
  const total = urgent ? Math.floor((subtotal * 12 + 5) / 10) : subtotal;
  const urgentSurcharge = total - subtotal;

  return {
    base: rule.base,
    includedHours: rule.inc,
    billedHours,
    extraHours,
    extraRate: rule.extra,
    extraCost,
    subtotal,
    urgentSurcharge,
    total,
  };
}

export function formatINR(amount: number): string {
  return `Rs ${amount.toLocaleString('en-IN')}`;
}
