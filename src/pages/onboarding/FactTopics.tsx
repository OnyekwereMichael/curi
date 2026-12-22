import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Check, Shuffle } from 'lucide-react';
import { OnboardingShell } from './OnboardingShell';
import { Pop, SpinTick } from '../../components/flow/Reveal';
import { AuthButton, AuthHeadline, AuthMascot } from '../../components/auth/AuthKit';
import { TOPIC_OPTIONS } from '../../lib/onboardingOptions';
import { getOnboardingDraft, updateOnboardingDraft } from '../../services/onboarding';

export function FactTopicsPage() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState<string[]>(() => getOnboardingDraft().factTopics);
  const [surpriseMe, setSurpriseMe] = useState(false);

  function toggle(topic: string) {
    setSurpriseMe(false);
    setSelected((prev) => (prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]));
  }

  function handleContinue() {
    updateOnboardingDraft({ factTopics: surpriseMe ? [] : selected });
    navigate('/onboarding/goal-reminder');
  }

  const bubble = surpriseMe
    ? 'Surprise it is. I love a mystery!'
    : selected.length >= 3
      ? `${selected.length} picked. Great taste!`
      : 'Pick a few you like.';

  return (
    <OnboardingShell
      step={4}
      totalSteps={6}
      backTo="/onboarding/words-per-day"
      skipTo="/onboarding/plan"
      cta={
        <AuthButton onClick={handleContinue} disabled={!surpriseMe && selected.length === 0} arrow>
          Continue
        </AuthButton>
      }
    >
      <AuthMascot mood={surpriseMe || selected.length >= 3 ? 'excited' : 'curious'} message={bubble} />
      <AuthHeadline
        before="What should your"
        accent="facts"
        after=" be about?"
        sub="Pick 3 or more. We rotate through them."
      />

      <div className="au-center">
        <div className="au-chips">
          {TOPIC_OPTIONS.map((topic) => {
            const active = !surpriseMe && selected.includes(topic);
            return (
              <Pop key={topic} picked={active}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggle(topic)}
                  className="au-chip"
                >
                  {active && (
                    <SpinTick>
                      <Check size={15} strokeWidth={3.4} />
                    </SpinTick>
                  )}
                  {topic}
                </button>
              </Pop>
            );
          })}
        </div>

        <button
          type="button"
          aria-pressed={surpriseMe}
          onClick={() => setSurpriseMe((v) => !v)}
          className="au-surprise"
        >
          <Shuffle size={17} strokeWidth={2.6} />
          Random, surprise me
        </button>

        <p className="au-mono au-count" aria-live="polite">
          {surpriseMe ? 'Surprise me selected' : `${selected.length} selected`}
        </p>
      </div>
    </OnboardingShell>
  );
}
