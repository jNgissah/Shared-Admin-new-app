/**
 * Single source of truth for classifying student finance payment lines (`des` / description),
 * consistent with Process Payment and financial detail screens.
 */

export type PaymentKind = 'discount' | 'school_fees' | 'canteen' | 'other_charges';

export function normalizeDes(des: unknown): string {
  if (des == null) return '';
  return String(des).trim();
}

/** Classify a payment line by its `des` field. */
export function getPaymentKind(des: unknown): PaymentKind {
  const d = normalizeDes(des).toLowerCase();
  if (d === 'discount' || d.includes('discount')) return 'discount';
  if (d === 'canteen' || d.includes('canteen')) {
    return 'canteen';
  }
  // Default / empty + explicit tuition/fee labels used across web + mobile
  if (
    !d ||
    d === 'school fees' ||
    d === 'school fee' ||
    d === 'fees' ||
    d === 'fee' ||
    d === 'tuition' ||
    d.includes('school fee') ||
    d.includes('tuition')
  ) {
    return 'school_fees';
  }
  return 'other_charges';
}

export function isDiscountPayment(des: unknown): boolean {
  return getPaymentKind(des) === 'discount';
}

export function isSchoolFeesPayment(des: unknown): boolean {
  return getPaymentKind(des) === 'school_fees';
}

export function isCanteenPaymentDes(des: unknown): boolean {
  return getPaymentKind(des) === 'canteen';
}

/** Non–school-fee, non-canteen, non-discount lines (misc charges, books, etc.) */
export function isOtherChargePayment(des: unknown): boolean {
  return getPaymentKind(des) === 'other_charges';
}

export function parseAmountPaid(payment: { amountpaid?: unknown }): number {
  const n = parseFloat(String(payment?.amountpaid ?? 0));
  return Number.isNaN(n) ? 0 : n;
}
