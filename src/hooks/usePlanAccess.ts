import { useCallback, useEffect, useState } from 'react';
import type { Tier } from '../lib/planConfig';
import { getPlanAccess, NO_ACCESS, verifyPlanPayment, type PlanAccess } from '../services/planAccess';

interface State {
  access: PlanAccess;
  loading: boolean;
  error: string | null;
}

/**
 * Whether the signed-in person has Curi Plus. Fails CLOSED: while loading, on any error, or if the
 * server cannot be reached, the answer is "no access".
 *
 * Also finishes a payment: Paystack returns people to /membership?reference=..., which we confirm
 * with the server before reading access, so they are let in immediately.
 */
export function usePlanAccess() {
  const [state, setState] = useState<State>({ access: NO_ACCESS, loading: true, error: null });

  const load = useCallback(async () => {
    // Development only (stripped from production builds): lets the owner view Plus features without paying.
    const devPro = import.meta.env.DEV && localStorage.getItem('curi_pro_unlock') === '1';
    if (devPro || (import.meta.env.DEV && localStorage.getItem('curi_plus_unlock') === '1')) {
      setState({
        access: { ...NO_ACCESS, plan: devPro ? 'pro' : 'plus', active: true, status: devPro ? 'admin' : 'active', maxShields: 5, streakRepairAvailable: true, aiCoach: { dailyLimit: 10, usedToday: 0 } },
        loading: false,
        error: null,
      });
      return;
    }
    setState((s) => ({ ...s, loading: true, error: null }));

    const params = new URLSearchParams(window.location.search);
    const reference = params.get('reference') ?? params.get('trxref');
    if (reference) {
      try {
        await verifyPlanPayment(reference);
      } catch {
        // fall through: the webhook may still activate it, and the read below shows the truth
      }
      params.delete('reference');
      params.delete('trxref');
      const qs = params.toString();
      window.history.replaceState(null, '', window.location.pathname + (qs ? `?${qs}` : ''));
    }

    try {
      setState({ access: await getPlanAccess(), loading: false, error: null });
    } catch {
      setState({ access: NO_ACCESS, loading: false, error: 'We could not check your membership. Please try again.' });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Admins have every plan so each one can be tried on the live site.
  const { active, plan, status } = state.access;
  const isMax = active && (plan === 'max' || status === 'admin');
  const isPro = isMax || (active && plan === 'pro');

  const tier: Tier | null = isMax ? 'max' : isPro ? 'pro' : active ? 'plus' : null;

  return { ...state, tier, isPro, isMax, refresh: load };
}
