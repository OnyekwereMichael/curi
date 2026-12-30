/**
 * Curi Plus is a paid tier. The prices shown here are display only: the amount actually
 * charged is fixed by the matching Paystack plan and re-checked on the server. Change the
 * Paystack plan, its PLUS_PRICE_*_KOBO secret, and this file together.
 */
export type BillingInterval = 'monthly' | 'quarterly' | 'yearly' | 'student_monthly';

export const PLUS_PRICES: Record<BillingInterval, number> = {
  monthly: 1500,
  quarterly: 4000,
  yearly: 15000,
  student_monthly: 800,
};

export const PLUS_PRICE_LABELS: Record<BillingInterval, string> = {
  monthly: '30 days',
  quarterly: '3 months',
  yearly: '1 year',
  student_monthly: 'month (student)',
};

export const formatNaira = (n: number) => `₦${n.toLocaleString('en-NG')}`;
