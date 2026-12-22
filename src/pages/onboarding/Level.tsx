import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { OnboardingShell } from './OnboardingShell';
import { Pop } from '../../components/flow/Reveal';
import { AuthButton, AuthHeadline, AuthMascot } from '../../components/auth/AuthKit';
import { LEVEL_OPTIONS } from '../../lib/onboardingOptions';
import { getOnboardingDraft, updateOnboardingDraft } from '../../services/onboarding';

export function LevelPage() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(() => {
    const draft = getOnboardingDraft();
    return LEVEL_OPTIONS.find((o) => o.label === draft.level)?.id ?? 'intermediate';
  });

  function handleContinue() {
    const option = LEVEL_OPTIONS.find((o) => o.id === selected);
    if (option) updateOnboardingDraft({ level: option.label });
    navigate('/onboarding/words-per-day');
  }

  return (
    <OnboardingShell
      step={2}
      totalSteps={6}
      backTo="/onboarding/word-style"
      skipTo="/onboarding/plan"
      cta={<AuthButton onClick={handleContinue} arrow>Continue</AuthButton>}
    >
      <AuthMascot mood="thinking" message="No wrong answer. I won't judge!" />
      <AuthHeadline
        before="How"
        accent="comfortable"
        after=" are you with English words?"
        sub="Pick the word that feels about right."
      />

      <div className="au-options">
        {LEVEL_OPTIONS.map((opt) => (
          <Pop key={opt.id} picked={selected === opt.id}>
            <button
              type="button"
              aria-pressed={selected === opt.id}
              onClick={() => setSelected(opt.id)}
              className="au-option"
            >
              <div>
                <p className="au-option-title">{opt.label}</p>
                <p className="au-option-body">{opt.body}</p>
              </div>
              <span className="au-example">{opt.example}</span>
            </button>
          </Pop>
        ))}
      </div>
    </OnboardingShell>
  );
}
