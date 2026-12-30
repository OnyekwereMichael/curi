// Shows each upgrade-offer moment at most once per session, per the paid-plans research
// doc's own rule: "never more than one offer in a session." sessionStorage (not localStorage)
// so every fresh app open gets a clean slate.
const KEY_PREFIX = 'curi_upsell_shown:';

export function shouldShowUpsell(id: string): boolean {
  try {
    return sessionStorage.getItem(KEY_PREFIX + id) !== '1';
  } catch {
    return true;
  }
}

export function markUpsellShown(id: string): void {
  try {
    sessionStorage.setItem(KEY_PREFIX + id, '1');
  } catch {
    // sessionStorage unavailable (e.g. private mode) — nothing to persist, just show it each time
  }
}
