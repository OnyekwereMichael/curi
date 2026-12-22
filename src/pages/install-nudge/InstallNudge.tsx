import { useNavigate } from 'react-router-dom';
import { useEffect, type ReactNode } from 'react';
import { Bell, Flame } from 'lucide-react';
import { motion } from 'framer-motion';
import { pop } from '../../components/flow/variants';
import { usePlatform } from '../../lib/usePlatform';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/superbase';
import { AuthShell, AuthMascot, AuthHeadline, AuthButton } from '../../components/auth/AuthKit';

const SafariShareIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ display: 'inline', margin: '0 4px', transform: 'translateY(-1px)', color: 'var(--au-clay-deep)' }}
    aria-hidden="true"
  >
    <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
    <polyline points="16 6 12 2 8 6" />
    <line x1="12" y1="2" x2="12" y2="15" />
  </svg>
);

function Step({ number, children }: { number: number; children: ReactNode }) {
  return (
    <motion.li className="au-step" variants={pop}>
      <span className="au-step-n">{number}</span>
      <p>{children}</p>
    </motion.li>
  );
}

function StepsCard({ children }: { children: ReactNode }) {
  return (
    <div className="au-panel">
      <ol className="au-steps">{children}</ol>
    </div>
  );
}

function PromptCard({ children }: { children: ReactNode }) {
  return (
    <div className="au-panel">
      <p className="au-note center">{children}</p>
    </div>
  );
}

export function InstallNudge() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { platform, installPromptEvent, isStandalone } = usePlatform();

  // Fire welcome email for all signup paths (email+password AND Google OAuth).
  // The edge function's idempotency guard (welcome_email_sent_at) prevents double-sends.
  useEffect(() => {
    if (!user) return;
    supabase.functions.invoke('send-welcome-email', {
      body: {
        userId: user.id,
        email: user.email,
        firstName: user.user_metadata?.full_name ?? user.user_metadata?.name ?? '',
      },
    }).catch(console.error);
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (isStandalone) {
      if (user) {
        supabase.from('users').update({ installed: true }).eq('id', user.id).then(() => {
          navigate('/notification-permission', { replace: true });
        });
      } else {
        navigate('/notification-permission', { replace: true });
      }
    }
  }, [isStandalone, navigate, user]);

  // Persists the installed flag to Supabase for this user
  async function markInstalled(installed: boolean) {
    if (!user) return;
    const { error } = await supabase
      .from('users')
      .update({ installed })
      .eq('id', user.id);

    if (error) console.error('Failed to update installed status:', error.message);
  }

  // Next step in the onboarding flow -> Notification Permission
  const completeOnboardingStep = async () => {
    await markInstalled(true);
    navigate('/notification-permission');
  };

  // Skip handling -> directly to Notification Permission
  const handleSkipInstall = async () => {
    await markInstalled(false);
    navigate('/notification-permission');
  };

  const handleInstallClick = async () => {
    if (installPromptEvent) {
      installPromptEvent.prompt();
      const choiceResult = await installPromptEvent.userChoice;
      if (choiceResult.outcome === 'accepted') {
        await completeOnboardingStep();
      }
    } else {
      await completeOnboardingStep();
    }
  };

  return (
    <AuthShell label="Almost there">
      <AuthMascot mood="idle" message="Keep me on your home screen?" />
      <AuthHeadline
        before="Keep Curi"
        accent="one tap"
        after=" away"
        sub="Installed, it opens instantly, works offline, and so your streak and reminders actually work."
      />

      <ul className="au-pills">
        <motion.li className="au-pill" variants={pop}><Bell size={14} strokeWidth={2.6} aria-hidden="true" />Daily reminders</motion.li>
        <motion.li className="au-pill" variants={pop}><Flame size={14} strokeWidth={2.6} aria-hidden="true" />Keep your streak</motion.li>
      </ul>

      {/* Instructions */}
      <section aria-label="How to install">
        {/* Android: automatic prompt available */}
        {platform === 'android' && installPromptEvent && (
          <PromptCard>Tap <strong>Install</strong> below to add Curi to your home screen.</PromptCard>
        )}

        {/* Android: manual steps */}
        {platform === 'android' && !installPromptEvent && (
          <StepsCard>
            <Step number={1}>
              Tap the menu icon (<strong>⋮</strong>) in your browser.
            </Step>
            <Step number={2}>
              Tap <strong>"Install app"</strong> or{' '}
              <strong>"Add to Home screen"</strong>.
            </Step>
          </StepsCard>
        )}

        {/* iOS: Safari steps */}
        {platform === 'ios' && (
          <StepsCard>
            <Step number={1}>
              Tap the <SafariShareIcon /> <strong>Share</strong> icon in Safari.
            </Step>
            <Step number={2}>
              Scroll down and tap <strong>"Add to Home Screen"</strong>.
            </Step>
            <Step number={3}>
              Tap <strong>"Add"</strong> in the top-right corner to finish.
            </Step>
          </StepsCard>
        )}

        {/* Desktop / other: manual steps */}
        {platform === 'other' && !installPromptEvent && (
          <StepsCard>
            <Step number={1}>
              Click the <strong>Install icon (⊕)</strong> in your browser address bar or menu.
            </Step>
            <Step number={2}>
              Click <strong>"Install"</strong> to add Curi to your device.
            </Step>
          </StepsCard>
        )}

        {/* Desktop / other: automatic prompt available */}
        {platform === 'other' && installPromptEvent && (
          <PromptCard>
            Click <strong>Install</strong> below to add Curi to your device. Takes less than a minute.
          </PromptCard>
        )}
      </section>

      {/* Actions */}
      <div className="au-actions">
        {installPromptEvent ? (
          <AuthButton onClick={handleInstallClick} arrow>Install</AuthButton>
        ) : platform === 'ios' ? (
          <AuthButton onClick={completeOnboardingStep} arrow>Got it</AuthButton>
        ) : (
          <AuthButton onClick={completeOnboardingStep} arrow>Continue</AuthButton>
        )}

        <button type="button" onClick={handleSkipInstall} className="au-textbtn">
          Skip for now
        </button>
      </div>
    </AuthShell>
  );
}
