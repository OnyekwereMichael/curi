import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Check } from 'lucide-react';
import { OnboardingShell } from './OnboardingShell';
import { Pop, SpinTick } from '../../components/flow/Reveal';
import { AuthButton, AuthHeadline, AuthMascot } from '../../components/auth/AuthKit';
import { WORD_STYLE_OPTIONS } from '../../lib/onboardingOptions';
import { getOnboardingDraft, updateOnboardingDraft } from '../../services/onboarding';

export function WordStylePage() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(() => {
    const draft = getOnboardingDraft();
    return WORD_STYLE_OPTIONS.find((o) => o.label === draft.wordStyle)?.id ?? 'mix';
  });

  function handleContinue() {
    const option = WORD_STYLE_OPTIONS.find((o) => o.id === selected);
    if (option) updateOnboardingDraft({ wordStyle: option.label });
    navigate('/onboarding/level');
  }

  return (
    <OnboardingShell
      step={1}
      totalSteps={6}
      skipTo="/onboarding/plan"
      cta={<AuthButton onClick={handleContinue} arrow>Continue</AuthButton>}
    >
      <AuthMascot mood="waving" message="Hi, I'm Curi. Let's set up your daily pouch." />
      <AuthHeadline
        before="What kind of"
        accent="words"
        after=" do you want?"
        sub="Pick the one that sounds most like you."
      />

      <div className="au-options">
        {WORD_STYLE_OPTIONS.map((opt) => {
          const active = selected === opt.id;
          return (
            <Pop key={opt.id} picked={active}>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => setSelected(opt.id)}
                className="au-option"
              >
                <div>
                  <p className="au-option-title">
                    {opt.label}
                    {opt.popular && <span className="au-tag">Popular</span>}
                  </p>
                  <p className="au-option-body">{opt.body}</p>
                </div>
                {active && (
                  <SpinTick className="au-check"><Check size={14} strokeWidth={3.4} /></SpinTick>
                )}
              </button>
            </Pop>
          );
        })}
      </div>
    </OnboardingShell>
  );
}
