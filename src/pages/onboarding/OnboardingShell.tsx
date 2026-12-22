import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { AuthCard, FloatingShapes } from '../../components/auth/AuthKit';
import { pop } from '../../components/flow/variants';
import '../../components/auth/auth.css';

interface Props {
  step: number;
  totalSteps: number;
  backTo?: string;
  /** Leave out on the last step, where skipping makes no sense. */
  skipTo?: string;
  /** The primary button for this step (usually an AuthButton). */
  cta: React.ReactNode;
  children: React.ReactNode;
}

// Where the track was on the previous screen, so it can glide from there.
let lastStep: number | null = null;

/** Progress track: a clay line, a node per step, and a "face" node on the current one. */
function StepTrack({ step, totalSteps }: { step: number; totalSteps: number }) {
  const [shown, setShown] = useState(() => lastStep ?? step);
  useEffect(() => {
    lastStep = step;
    const timer = setTimeout(() => setShown(step), 180);
    return () => clearTimeout(timer);
  }, [step]);
  const span = Math.max(totalSteps - 1, 1);
  return (
    <div
      className="au-track"
      role="progressbar"
      aria-label="Setup progress"
      aria-valuemin={1}
      aria-valuemax={totalSteps}
      aria-valuenow={step}
    >
      <div className="au-track-line">
        <div className="au-track-fill" style={{ width: `${((shown - 1) / span) * 100}%` }} />
      </div>
      {Array.from({ length: totalSteps }, (_, i) => {
        const n = i + 1;
        const state = n < shown ? 'done' : n === shown ? 'current' : 'todo';
        return <span key={n} className="au-node" data-state={state} style={{ left: `${(i / span) * 100}%` }} />;
      })}
    </div>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Shared chrome for the onboarding wizard: label + counter, progress track, sticky back / skip / continue. */
export function OnboardingShell({ step, totalSteps, backTo, skipTo, cta, children }: Props) {
  const navigate = useNavigate();

  return (
    <div className="auth-page">
      <FloatingShapes />
      <header className="au-top narrow">
        <span className="au-mono">Let&rsquo;s set things up</span>
        <span className="au-mono" aria-hidden="true">{pad(step)} of {pad(totalSteps)}</span>
      </header>
      <StepTrack step={step} totalSteps={totalSteps} />

      <main className="au-main with-footer">
        <AuthCard className="wide">{children}</AuthCard>
      </main>

      <footer className="au-footer">
        <div className="au-footer-in">
          <motion.div className="cta" variants={pop}>{cta}</motion.div>
          {backTo && (
            <button type="button" className="au-textbtn back" onClick={() => navigate(backTo)}>
              <ArrowLeft size={17} strokeWidth={2.6} /> Back
            </button>
          )}
          {skipTo && (
            <button type="button" className="au-textbtn skip" onClick={() => navigate(skipTo)}>
              Skip
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
