import { useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { usePlanAccess } from '../hooks/usePlanAccess';

const HOURS_48 = 48 * 60 * 60 * 1000;

/** Curi Plus: the in-app half of the trial-ending reminder (see also
 * send-plus-trial-reminder for the matching email). Self-contained, renders null when
 * not applicable — same convention as OfflineBanner/EmailVerificationBanner. */
export function TrialEndingBanner() {
  const navigate = useNavigate();
  const { access } = usePlanAccess();

  if (access.status !== 'trialing' || !access.trialEndsAt) return null;
  const msLeft = new Date(access.trialEndsAt).getTime() - Date.now();
  if (msLeft > HOURS_48 || msLeft <= 0) return null;

  const hoursLeft = Math.max(1, Math.round(msLeft / (60 * 60 * 1000)));

  return (
    <button
      onClick={() => navigate('/membership')}
      className="w-full bg-gold-50 border-b border-gold-500/20 px-4 py-2.5 flex items-center gap-2 text-sm font-ui font-medium text-gold-700 hover:bg-gold-50/70 transition-colors"
    >
      <Sparkles size={15} className="flex-shrink-0" />
      Your Plus trial ends in {hoursLeft} hour{hoursLeft !== 1 ? 's' : ''} — add a plan to keep it
    </button>
  );
}
