import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { pop, SUCCESS_HOLD_MS, wait } from '../../components/flow/variants';
import { OnboardingShell } from './OnboardingShell';
import { AuthButton, AuthHeadline, AuthMascot } from '../../components/auth/AuthKit';
import { getOnboardingDraft, completeOnboarding } from '../../services/onboarding';

export function PlanSummaryPage() {
  const navigate = useNavigate();
  const [starting, setStarting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [draft] = useState(getOnboardingDraft);

  async function handleStart() {
    setStarting(true);
    try {
      await completeOnboarding();
    } catch (e) {
      // Don't trap the user in the wizard over a save failure — their
      // per-step answers were already saved; Settings can fix the rest.
      console.error('completeOnboarding failed', e);
    }
    setSuccess(true);
    await wait(SUCCESS_HOLD_MS);
    // Onboarding is done — continue into the real install-nudge flow.
    navigate('/install-nudge');
  }

  return (
    <OnboardingShell
      step={6}
      totalSteps={6}
      backTo="/onboarding/goal-reminder"
      cta={
        <AuthButton onClick={handleStart} isLoading={starting} success={success} arrow>
          Start today&rsquo;s plan
        </AuthButton>
      }
    >
      <AuthMascot mood="cheering" message="All set. Ready when you are!" />
      <AuthHeadline
        before="Here's your daily"
        accent="plan"
        sub="About 4 minutes, every morning."
      />

      <div className="au-panel flush">
        <motion.div className="au-row" variants={pop}>
          <span className="au-row-n">{draft.wordsPerDay}</span>
          <div>
            <p className="au-row-t">words a day</p>
            <p className="au-row-b">{draft.wordStyle} · {draft.level}</p>
          </div>
        </motion.div>
        <motion.div className="au-row" variants={pop}>
          <span className="au-row-n">1</span>
          <div>
            <p className="au-row-t">fact a day</p>
            <p className="au-row-b">
              {draft.factTopics.length > 0 ? draft.factTopics.join(', ') : 'Surprise me'}
            </p>
          </div>
        </motion.div>
        <motion.div className="au-row" variants={pop}>
          <span className="au-row-n">1</span>
          <div>
            <p className="au-row-t">quiz a day</p>
            <p className="au-row-b">5 questions, counts your streak</p>
          </div>
        </motion.div>
        <motion.div className="au-row" variants={pop}>
          <span className="au-row-n">{draft.weeklyGoalDays}</span>
          <div>
            <p className="au-row-t">days a week</p>
            <p className="au-row-b">Reminder: {draft.reminderTime}</p>
          </div>
        </motion.div>
      </div>

      <p className="au-legal">Change anything later in Settings.</p>
    </OnboardingShell>
  );
}
