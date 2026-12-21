/**
 * Stories is a paid feature. The price shown here is display only: the amount that is actually
 * charged is fixed by the Paystack plan and re-checked on the server (STORIES_PRICE_KOBO).
 * Change all three together.
 */
export const STORIES_PRICE_NGN = 1200;

export const formatNaira = (n: number) => `₦${n.toLocaleString('en-NG')}`;
