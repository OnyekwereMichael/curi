import { useEffect, useState, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { getActivity, subscribeActivity } from '../../lib/netActivity';
import { CuriLoader } from './CuriLoader';

const SHOW_AFTER_MS = 150; // quick answers never flash a loader
const PAGE_SETTLE_MS = 300; // pages often fetch in two steps; don't blink between them

/** True once `on` has stayed true for `delay`; drops as soon as `on` does. */
function useDelayed(on: boolean, delay: number) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!on) return setLate(false);
    const timer = setTimeout(() => setLate(true), delay);
    return () => clearTimeout(timer);
  }, [on, delay]);
  return on && late;
}

/** Curi's mark on a small disc in the middle of the screen. */
function Disc() {
  return (
    <span className="grid place-items-center rounded-full bg-surface border-2 border-ink-900 text-ink-900 p-3 shadow-modal">
      <CuriLoader size={56} />
    </span>
  );
}

/** A whole page that isn't here yet. */
export function PageLoader() {
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center pointer-events-none" role="status">
      <Disc />
      <span className="sr-only">Loading</span>
    </div>
  );
}

/** Watches the network and shows the loader for slow page loads and for taps that are still working. */
export function GlobalLoader() {
  const { blocking, reading } = useSyncExternalStore(subscribeActivity, getActivity, getActivity);
  const { pathname } = useLocation();

  // A page counts as "loading" from the moment it opens until its first fetches have finished.
  const [loadingPage, setLoadingPage] = useState(pathname);
  useEffect(() => setLoadingPage(pathname), [pathname]);
  useEffect(() => {
    if (reading > 0 || !loadingPage) return;
    const timer = setTimeout(() => setLoadingPage(''), PAGE_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [reading, loadingPage]);

  const pageSlow = useDelayed(!!loadingPage && reading > 0, SHOW_AFTER_MS);
  const tapSlow = useDelayed(blocking > 0, SHOW_AFTER_MS);

  // While a tap is working the screen takes no more taps, so nothing gets sent twice.
  if (blocking > 0) {
    return (
      <div
        className={`fixed inset-0 z-[200] flex items-center justify-center cursor-wait ${tapSlow ? 'bg-paper/40' : ''}`}
        role="status"
        aria-busy="true"
      >
        {tapSlow && <Disc />}
        <span className="sr-only">Working</span>
      </div>
    );
  }
  return pageSlow ? <PageLoader /> : null;
}
