import { useCallback, useEffect, useState } from 'react';
import { getStoriesAccess, NO_ACCESS, verifyStoriesPayment, type StoriesAccess } from '../services/storiesAccess';

interface State {
  access: StoriesAccess;
  loading: boolean;
  error: string | null;
}

/**
 * Whether the signed-in person has paid for Stories. Fails CLOSED: while loading, on any error, or if the
 * server cannot be reached, the answer is "no access".
 *
 * Also finishes a payment: Paystack returns people to /stories?reference=..., which we confirm with the
 * server before reading access, so they are let in immediately.
 */
export function useStoriesAccess() {
  const [state, setState] = useState<State>({ access: NO_ACCESS, loading: true, error: null });

  const load = useCallback(async () => {
    // Development only (stripped from production builds): lets the owner view the page without paying.
    if (import.meta.env.DEV && localStorage.getItem('curi_stories_unlock') === '1') {
      setState({ access: { active: true, status: 'admin', renews: false, periodEnd: null }, loading: false, error: null });
      return;
    }
    setState((s) => ({ ...s, loading: true, error: null }));

    const params = new URLSearchParams(window.location.search);
    const reference = params.get('reference') ?? params.get('trxref');
    if (reference) {
      try {
        await verifyStoriesPayment(reference);
      } catch {
        // fall through: the webhook may still activate it, and the read below shows the truth
      }
      params.delete('reference');
      params.delete('trxref');
      const qs = params.toString();
      window.history.replaceState(null, '', window.location.pathname + (qs ? `?${qs}` : ''));
    }

    try {
      setState({ access: await getStoriesAccess(), loading: false, error: null });
    } catch {
      setState({ access: NO_ACCESS, loading: false, error: 'We could not check your subscription. Please try again.' });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { ...state, refresh: load };
}
