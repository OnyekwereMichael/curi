import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { OnboardingShell } from './OnboardingShell';
import { Pop } from '../../components/flow/Reveal';
import { AuthButton, AuthHeadline, AuthMascot } from '../../components/auth/AuthKit';
import { WEEKLY_GOAL_OPTIONS, REMINDER_TIME_OPTIONS } from '../../lib/onboardingOptions';
import { getOnboardingDraft, updateOnboardingDraft } from '../../services/onboarding';

const GOAL_LABELS: Record<number, string> = { 3: 'Easy', 5: 'Steady', 7: 'Daily' };

export function GoalReminderPage() {
  const navigate = useNavigate();
  const [weeklyGoalDays, setWeeklyGoalDays] = useState(() => getOnboardingDraft().weeklyGoalDays);
  const [reminderTime, setReminderTime] = useState(() => getOnboardingDraft().reminderTime);

  function handleContinue() {
    updateOnboardingDraft({ weeklyGoalDays, reminderTime });
    navigate('/onboarding/plan');
  }

  return (
    <OnboardingShell
      step={5}
      totalSteps={6}
      backTo="/onboarding/fact-topics"
      skipTo="/onboarding/plan"
      cta={<AuthButton onClick={handleContinue} arrow>See my plan</AuthButton>}
    >
      <AuthMascot mood="idle" message="Little and often beats a big push." />
      <AuthHeadline
        before="Set a gentle"
        accent="rhythm"
        sub="How often, and when should I nudge you?"
      />

      <div className="au-panel">
        <span className="au-mono">Days a week</span>
        <div className="au-chips fill">
          {WEEKLY_GOAL_OPTIONS.map((n) => (
            <Pop key={n} picked={weeklyGoalDays === n}>
              <button
                type="button"
                aria-pressed={weeklyGoalDays === n}
                onClick={() => setWeeklyGoalDays(n)}
                className="au-chip"
              >
                {n} · {GOAL_LABELS[n]}
              </button>
            </Pop>
          ))}
        </div>
      </div>

      <div className="au-panel">
        <span className="au-mono">Remind me at</span>
        <div className="au-chips fill">
          {REMINDER_TIME_OPTIONS.map((t) => (
            <Pop key={t} picked={reminderTime === t}>
              <button
                type="button"
                aria-pressed={reminderTime === t}
                onClick={() => setReminderTime(t)}
                className="au-chip"
              >
                {t}
              </button>
            </Pop>
          ))}
        </div>
      </div>
    </OnboardingShell>
  );
}
