import { NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, BookOpen, LogOut, Download, LineChart, User, Gamepad2, Trophy, X /* , Clapperboard */ } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/superbase';
import { usePlatform } from '../lib/usePlatform';
import { cn } from '../lib/utils';
import { FEATURES, TIER_NAMES } from '../lib/features';
import logo from '../../public/icon-192.png'
import './nav-skin.css';

export const NAV_ITEMS = [
  { to: '/home', icon: Home, label: 'Today' },
  { to: '/collection', icon: BookOpen, label: 'Review' },
  { to: '/play', icon: Gamepad2, label: 'Play' },
  // Stories is hidden from the menu for now (the page and route still exist). Un-comment this line, and the Clapperboard import above, to bring the tab back.
  // { to: '/stories', icon: Clapperboard, label: 'Stories' },
  { to: '/leaderboard', icon: Trophy, label: 'Ranks' },
  { to: '/progress', icon: LineChart, label: 'Progress' },
  { to: '/profile', icon: User, label: 'You' },
];

function NavItem({
  to,
  icon: Icon,
  label,
  badge,
  roomy = false,
}: {
  to: string;
  icon: React.ElementType;
  label: string;
  badge?: string;
  roomy?: boolean;
}) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 px-4 rounded-control font-medium font-ui transition-all duration-200',
          roomy ? 'py-3.5 text-base' : 'py-2 text-sm',
          isActive
            ? 'bg-ember-50 text-ember-600 font-semibold'
            : 'text-ink-500 hover:text-ink-900 hover:bg-ink-900/5'
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon size={roomy ? 20 : 18} strokeWidth={isActive ? 2.5 : 2} />
          <span>{label}</span>
          {badge && <span className="ml-auto rounded-full bg-gold-50 text-gold-700 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">{badge}</span>}
        </>
      )}
    </NavLink>
  );
}

/**
 * The menu itself: logo, the tabs, install/log-out and the user card. The desktop rail and the
 * mobile slide-out drawer both render this. In the drawer (`animated`) the items glide in one by one.
 */
export function NavPanel({ animated = false, roomy = false, onClose }: { animated?: boolean; roomy?: boolean; onClose?: () => void }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { isStandalone } = usePlatform();

  const fullName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    'Learner';

  const avatarUrl = user?.user_metadata?.avatar_url;

  const initials = fullName
    .split(' ')
    .map((n: string) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  async function handleLogout() {
    await supabase.auth.signOut();
    navigate('/login');
  }

  const glide = (i: number, children: React.ReactNode) =>
    animated ? (
      <motion.div key={i} initial={{ opacity: 0, x: -28 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.09, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
        {children}
      </motion.div>
    ) : (
      <div key={i}>{children}</div>
    );

  return (
    <>
      {/* Header */}
      <div className="flex items-center gap-2 px-6 pt-6 pb-4">
        <img src={logo} alt="Curi" className="w-8 h-8 rounded-lg" />
        <span className="font-display font-bold text-xl text-ink-900 tracking-tight">Curi</span>
        {onClose && (
          <button onClick={onClose} aria-label="Close menu" className="ml-auto -mr-2 grid h-10 w-10 place-items-center rounded-full text-ink-500 hover:text-ink-900">
            <X size={20} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 flex flex-col gap-1 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden" aria-label="Main">
        <p className="text-xs font-semibold text-ink-500 uppercase tracking-wider px-4 mb-2 mt-2 font-ui">
          Learn
        </p>
        {NAV_ITEMS.map((item, i) => glide(i, <NavItem {...item} roomy={roomy} />))}
        <p className="text-xs font-semibold text-ink-500 uppercase tracking-wider px-4 mb-1 mt-3 font-ui">
          Premium
        </p>
        {FEATURES.map((f, i) => glide(NAV_ITEMS.length + i, <NavItem to={f.to} icon={f.icon} label={f.tab} badge={TIER_NAMES[f.tier]} roomy={roomy} />))}
      </nav>

      {/* Bottom actions */}
      <div className="p-4 flex flex-col gap-2 border-t border-line">
        {!isStandalone && (
          <button
            onClick={() => navigate('/install-nudge')}
            className={cn('flex items-center gap-3 px-4 py-3 rounded-control font-medium font-ui text-ink-500 hover:bg-moss-50 hover:text-moss-600 transition-all duration-200 w-full text-left', roomy ? 'text-base' : 'text-sm')}
          >
            <Download size={18} strokeWidth={2} />
            <span>Install App</span>
          </button>
        )}

        <button
          onClick={handleLogout}
          className={cn('flex items-center gap-3 px-4 py-3 rounded-control font-medium font-ui text-ink-500 hover:text-ember-600 hover:bg-ember-50 transition-all duration-200 w-full text-left', roomy ? 'text-base' : 'text-sm')}
        >
          <LogOut size={18} strokeWidth={2} />
          <span>Log out</span>
        </button>

        <div className="mb-2 p-4 rounded-card bg-surface border border-line shadow-card">
          <div className="flex items-center gap-3">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={fullName}
                className="w-10 h-10 rounded-full object-cover ring-2 ring-ember-500/20 flex-shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-ember-50 text-ember-600 flex items-center justify-center text-sm font-bold flex-shrink-0 font-ui">
                {initials}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink-900 truncate font-ui">{fullName}</p>
              <p className="text-xs text-ink-500 truncate font-ui">{user?.email}</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/**
 * Desktop left rail: 240px, always visible at lg+. On mobile the same menu lives in the
 * hamburger drawer (see MobileMenu), so this component renders nothing below lg.
 */
export function Sidebar() {
  return (
    <aside className="nav-skin hidden lg:flex flex-col w-60 shrink-0 h-screen sticky top-0 bg-paper border-r border-line">
      <NavPanel />
    </aside>
  );
}
