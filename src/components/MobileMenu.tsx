import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { NavPanel } from './Sidebar';
import { usePrefersReducedMotion } from '../lib/useReducedMotionPref';
import './nav-skin.css';

/** Hamburger button for the top bar (mobile only). The three lines morph into an X and the whole icon spins as the menu opens and closes. */
export function HamburgerButton({ open, onClick }: { open: boolean; onClick: () => void }) {
  const reduced = usePrefersReducedMotion();
  const t = reduced ? { duration: 0 } : { duration: 0.5, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] };
  return (
    <button
      id="mobile-menu-button"
      type="button"
      onClick={onClick}
      aria-label={open ? 'Close menu' : 'Open menu'}
      aria-expanded={open}
      aria-controls="mobile-menu"
      className="lg:hidden grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-900 hover:bg-ink-900/5 transition-colors"
    >
      <motion.span className="relative block h-4 w-5" animate={{ rotate: open ? 180 : 0 }} transition={t}>
        <motion.span className="absolute left-0 h-0.5 w-5 rounded-full bg-current" style={{ top: 0 }} animate={open ? { y: 7, rotate: 45 } : { y: 0, rotate: 0 }} transition={t} />
        <motion.span className="absolute left-0 h-0.5 w-5 rounded-full bg-current" style={{ top: 7 }} animate={{ opacity: open ? 0 : 1, scaleX: open ? 0.2 : 1 }} transition={t} />
        <motion.span className="absolute left-0 h-0.5 w-5 rounded-full bg-current" style={{ top: 14 }} animate={open ? { y: -7, rotate: -45 } : { y: 0, rotate: 0 }} transition={t} />
      </motion.span>
    </button>
  );
}

/** Slide-out menu for mobile: the same tabs as the desktop rail, animated in and out. */
export function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { pathname } = useLocation();
  const reduced = usePrefersReducedMotion();

  // Going to another page closes the menu.
  useEffect(() => { onClose(); }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    const focusTimer = window.setTimeout(() => document.querySelector<HTMLElement>('#mobile-menu nav a')?.focus(), 600);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prev;
      document.getElementById('mobile-menu-button')?.focus();
    };
  }, [open, onClose]);

  const slideIn = reduced ? { duration: 0 } : { duration: 0.55, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] };
  const slideOut = reduced ? { duration: 0 } : { duration: 0.42, ease: [0.4, 0, 0.6, 1] as [number, number, number, number] };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="scrim"
            className="lg:hidden fixed inset-0 z-[60] bg-black/50"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.45 }}
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.aside
            key="panel"
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="nav-skin lg:hidden fixed inset-y-0 left-0 z-[70] flex w-[min(84vw,320px)] flex-col bg-paper border-r border-line shadow-raised pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
            initial={{ x: '-100%' }} animate={{ x: 0, transition: slideIn }} exit={{ x: '-100%', transition: slideOut }}
          >
            <NavPanel animated={!reduced} roomy onClose={onClose} />
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
