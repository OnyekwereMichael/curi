/**
 * Curi Plus, Pro and Max are the paid tiers. The prices shown here are display only: the amount actually
 * charged is fixed by the matching Paystack plan and re-checked on the server. Change the
 * Paystack plan, its PLUS_, PRO_ or MAX_PRICE_*_KOBO secret, and this file together.
 */
export type BillingInterval = 'monthly' | 'quarterly' | 'yearly' | 'student_monthly';

export type Tier = 'plus' | 'pro' | 'max';

export const TIER_RANK: Record<Tier, number> = { plus: 1, pro: 2, max: 3 };

export const PLAN_PRICES: Record<Tier, Record<BillingInterval, number | null>> = {
  plus: { monthly: 1500, quarterly: 4000, yearly: 15000, student_monthly: 800 },
  pro: { monthly: 2400, quarterly: 6500, yearly: 24000, student_monthly: 1300 },
  max: { monthly: 4500, quarterly: 12000, yearly: 45000, student_monthly: null },
};

export const PRICE_LABELS: Record<BillingInterval, string> = {
  monthly: '30 days',
  quarterly: '3 months',
  yearly: '1 year',
  student_monthly: 'month (student)',
};

export const formatNaira = (n: number) => `₦${n.toLocaleString('en-NG')}`;
