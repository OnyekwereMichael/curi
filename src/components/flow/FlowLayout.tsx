import { Suspense, useEffect, useState } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../../lib/useReducedMotionPref';
import { FlowDirection } from './direction';
import { stagger } from './variants';
import './flow.css';

/** Screens in the order a new user meets them; decides which way a transition turns. */
const ORDER = [
  '/welcome',
  '/signup',
  '/login',
  '/forgot-password',
  '/reset-password',
  '/check-email',
  '/onboarding/word-style',
  '/onboarding/level',
  '/onboarding/words-per-day',
  '/onboarding/fact-topics',
  '/onboarding/goal-reminder',
  '/onboarding/plan',
  '/install-nudge',
  '/notification-permission',
];

/** Screens that keep the app's themed look; the rest sit on the sign-up cream. */
const THEMED = ['/welcome', '/forgot-password', '/reset-password'];

/** Fetch the lazy screens up front so a transition never waits on the network.
    Same modules as the lazy() calls in App.tsx. */
function preloadScreens() {
  void Promise.allSettled([
    import('../../pages/check-email/CheckEmail'),
    import('../../pages/forgot-password/ForgotPassword'),
    import('../../pages/reset-password/ResetPassword'),
    import('../../pages/onboarding/WordStyle'),
    import('../../pages/onboarding/Level'),
    import('../../pages/onboarding/WordsPerDay'),
    import('../../pages/onboarding/FactTopics'),
    import('../../pages/onboarding/GoalReminder'),
    import('../../pages/onboarding/PlanSummary'),
    import('../../pages/install-nudge/InstallNudge'),
    import('../../pages/notification-permission/NotificationPermission'),
  ]);
}

/** Route layout that animates one screen out before the next one comes in. */
export function FlowLayout() {
  const { pathname } = useLocation();
  const outlet = useOutlet();
  const reduceMotion = usePrefersReducedMotion();

  useEffect(preloadScreens, []);

  const [nav, setNav] = useState({ path: pathname, dir: 1 });
  if (nav.path !== pathname) {
    setNav({ path: pathname, dir: ORDER.indexOf(pathname) < ORDER.indexOf(nav.path) ? -1 : 1 });
  }

  return (
    <MotionConfig reducedMotion={reduceMotion ? 'always' : 'never'}>
      <FlowDirection.Provider value={nav.dir}>
        <div className="flow-root">
          <AnimatePresence mode="wait" custom={nav.dir} onExitComplete={() => window.scrollTo(0, 0)}>
            <motion.div key={pathname} variants={stagger} initial="hidden" animate="show" exit="exit">
              {/* Own boundary, so a lazy screen loading doesn't unmount the transition. */}
              <Suspense
                fallback={<div className={`min-h-dvh ${THEMED.includes(pathname) ? 'bg-paper' : 'flow-cream'}`} aria-busy="true" />}
              >
                {outlet}
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </div>
      </FlowDirection.Provider>
    </MotionConfig>
  );
}
