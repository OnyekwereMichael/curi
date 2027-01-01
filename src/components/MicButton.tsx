import { useEffect, useRef, useState } from 'react';
import { Mic, Square } from 'lucide-react';
import { addSpoken, dictationProblem, getRecogniser, type Recogniser } from '../lib/dictation';
import { cn } from '../lib/utils';

/** Tap and speak: the words appear in the box as they are said. Renders nothing where unsupported. */
export function MicButton({ value, max, onChange, disabled }: {
  /** What the box holds now; speech is added after it. */
  value: string;
  max: number;
  onChange: (text: string) => void;
  disabled?: boolean;
}) {
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const current = useRef<Recogniser | null>(null);
  const Recognition = getRecogniser();

  // Stop listening if the box goes away or is being sent, so late words don't land in the next one.
  useEffect(() => {
    if (disabled) current.current?.abort();
  }, [disabled]);
  useEffect(() => () => current.current?.abort(), []);

  if (!Recognition) return null;

  function toggle() {
    if (listening) {
      current.current?.stop();
      return;
    }
    const recogniser = new Recognition!();
    recogniser.lang = 'en-NG';
    recogniser.interimResults = true; // guesses arrive while the learner is still talking
    recogniser.continuous = false;
    // Each event holds everything heard so far, so it replaces the last guess instead of piling up.
    const typed = value;
    recogniser.onresult = (event) =>
      onChange(addSpoken(typed, Array.from(event.results, (r) => r[0].transcript.trim()).join(' '), max));
    recogniser.onerror = (event) => setProblem(dictationProblem(event.error));
    recogniser.onend = () => setListening(false);
    current.current = recogniser;
    setProblem(null);
    try {
      recogniser.start();
      setListening(true);
    } catch {
      setProblem(dictationProblem('start'));
    }
  }

  return (
    <span className="relative flex-shrink-0">
      <button
        type="button"
        onClick={toggle}
        disabled={disabled}
        aria-label={listening ? 'Stop listening' : 'Speak instead of typing'}
        aria-pressed={listening}
        className={cn(
          'h-11 w-11 rounded-control border flex items-center justify-center transition-colors disabled:opacity-60',
          listening ? 'bg-ember-50 border-ember-500 text-ember-600 animate-pulse' : 'bg-paper border-line-strong text-ink-900',
        )}
      >
        {listening ? <Square size={16} /> : <Mic size={18} />}
      </button>
      {(listening || problem) && (
        <span role="status" className="absolute bottom-full right-0 mb-2 w-max max-w-56 rounded-control bg-ink-900 px-3 py-1.5 text-xs text-paper">
          {listening ? 'Listening… speak now' : problem}
        </span>
      )}
    </span>
  );
}
