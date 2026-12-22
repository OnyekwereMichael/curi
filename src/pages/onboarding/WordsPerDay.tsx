import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { OnboardingShell } from './OnboardingShell';
import { Pop } from '../../components/flow/Reveal';
import { AuthButton, AuthHeadline, AuthMascot } from '../../components/auth/AuthKit';
import { WORDS_PER_DAY_OPTIONS } from '../../lib/onboardingOptions';
import { getOnboardingDraft, updateOnboardingDraft } from '../../services/onboarding';

const TIME_ESTIMATE: Record<number, string> = { 1: '2 min', 3: '4 min', 5: '6 min' };

export function WordsPerDayPage() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(() => getOnboardingDraft().wordsPerDay);

  function handleContinue() {
    updateOnboardingDraft({ wordsPerDay: selected });
    navigate('/onboarding/fact-topics');
  }

  return (
    <OnboardingShell
      step={3}
      totalSteps={6}
      backTo="/onboarding/level"
      skipTo="/onboarding/plan"
      cta={<AuthButton onClick={handleContinue} arrow>Continue</AuthButton>}
    >
      <AuthMascot mood="excited" message={`${selected} is my favourite number of pebbles.`} />
      <AuthHeadline
        before="How many"
        accent="words"
        after=" a day?"
        sub="You can change this later in Settings."
      />

      <div className="au-tiles">
        {WORDS_PER_DAY_OPTIONS.map((n) => (
          <Pop key={n} picked={selected === n}>
            <button
              type="button"
              aria-pressed={selected === n}
              onClick={() => setSelected(n)}
              className="au-tile"
            >
              <span className="au-tile-n">{n}</span>
              <span className="au-tile-u">word{n !== 1 ? 's' : ''}</span>
              <span className="au-tile-t">about {TIME_ESTIMATE[n]}</span>
            </button>
          </Pop>
        ))}
      </div>
    </OnboardingShell>
  );
}
