import { useState, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Volume2, AlertCircle } from 'lucide-react';
import { Otter } from './Otter';
import { stagger } from './flow/variants';
import { rise } from './home/variants';
import './dictionary.css';
import { cn } from '../lib/utils';
import { useToast } from './ui/Toast';
import type { DictionaryEntry } from '../hooks/useDictionary';

/* ───────────── Loading skeleton ───────────── */

function ResultSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading definition"
      className="flex animate-pulse flex-col gap-6 rounded-card border border-line bg-paper p-5 shadow-card sm:p-6"
    >
      {/* Word + phonetic + audio */}
      <div className="flex items-start justify-between gap-4 border-b border-line pb-5">
        <div className="flex w-full flex-col gap-3">
          <div className="h-9 w-2/5 rounded-lg bg-ink-900/10" />
          <div className="h-5 w-24 rounded-full bg-ink-900/10" />
        </div>
        <div className="h-11 w-11 flex-shrink-0 rounded-full bg-ink-900/10" />
      </div>

      {/* Part of speech */}
      <div className="flex items-center gap-3">
        <div className="h-3 w-16 rounded bg-ink-900/10" />
        <div className="h-px flex-1 bg-ink-900/10" />
      </div>

      {/* Definitions */}
      <div className="flex flex-col gap-5">
        {[0, 1].map((i) => (
          <div key={i} className="flex gap-3">
            <div className="h-6 w-6 flex-shrink-0 rounded-full bg-ink-900/10" />
            <div className="flex w-full flex-col gap-2">
              <div className="h-4 w-full rounded bg-ink-900/10" />
              <div className="h-4 w-4/5 rounded bg-ink-900/10" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───────────── Error state ───────────── */

function ErrorState({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-4 rounded-card border border-line bg-paper px-6 py-10 text-center shadow-card"
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-card bg-ember-50">
        <AlertCircle size={26} className="text-ember-600" aria-hidden="true" />
      </div>
      <div>
        <p className="mb-1 font-display text-lg font-bold text-ink-900">
          Word not found
        </p>
        <p className="mx-auto max-w-xs text-sm leading-relaxed text-ink-500">
          {message}
        </p>
      </div>
    </div>
  );
}

/* ───────────── Empty state (before search) ───────────── */

export function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-3 py-8 text-center font-ui">
      <Otter mood="curious" size={88} breathe />
      <div>
        <p className="mb-1 font-display text-xl font-bold text-ink-900">Ooh. What are we looking up?</p>
        <p className="mx-auto max-w-xs text-sm leading-relaxed text-ink-500">
          Type a word to see how it sounds, what it means and how people use it.
        </p>
      </div>
    </div>
  );
}

/* ───────────── Main result ───────────── */

interface DictionaryResultProps {
  data: DictionaryEntry | null;
  loading: boolean;
  error: string | null;
  searched: boolean;
}

export function DictionaryResult({
  data,
  loading,
  error,
  searched,
}: DictionaryResultProps) {
  if (loading) return <ResultSkeleton />;
  if (error) return <ErrorState message={error} />;
  if (!searched) return <EmptyState />;
  if (!data) return null;

  return <DefinitionCard entry={data} />;
}

/* ───────────── Definition card ───────────── */

function DefinitionCard({ entry }: { entry: DictionaryEntry }) {
  const { word, phonetic, phoneticAudioUrl, meanings } = entry;

  return (
    // Keyed by word so a new look-up plays the entrance again.
    <motion.article key={word} variants={stagger} initial="hidden" animate="show" className="flex flex-col gap-5 font-ui">
      <motion.header variants={rise} className="overflow-hidden rounded-sheet border border-line bg-surface shadow-card">
        <div className="dx-head flex items-center justify-between gap-4 bg-ember-50 p-5 sm:p-6">
          <div className="flex min-w-0 flex-col gap-2">
            <h2 className="break-words font-display text-4xl font-bold capitalize leading-tight tracking-tight text-ink-900 sm:text-5xl">
              {word}
            </h2>
            {phonetic && <span className="w-fit font-utility text-sm font-semibold tracking-wide text-ember-600">{phonetic}</span>}
          </div>
          <AudioButton word={word} audioUrl={phoneticAudioUrl} />
        </div>
        <p className="px-5 py-3 text-xs font-semibold text-ink-500 sm:px-6">
          {meanings.map((m) => m.partOfSpeech).filter((p, i, all) => all.indexOf(p) === i).join(' · ')}
        </p>
      </motion.header>

      {meanings.map((meaning, idx) => (
        <motion.section key={`${meaning.partOfSpeech}-${idx}`} variants={rise} className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-6">
          <span className="dx-tag mb-4 inline-block rounded-full bg-ink-900 px-3 py-1 text-xs font-bold uppercase tracking-widest text-paper">
            {meaning.partOfSpeech}
          </span>
          <ol className="flex flex-col gap-5">
            {meaning.definitions.map((def, dIdx) => (
              <li key={dIdx} className="flex gap-3">
                <span className="dx-num flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-ember-50 text-xs font-bold text-ember-600">
                  {dIdx + 1}
                </span>
                <div className="flex min-w-0 flex-col gap-2 pt-0.5">
                  <p className="text-[15px] font-medium leading-relaxed text-ink-900">{def.definition}</p>
                  {def.example && (
                    <p className="rounded-control border-l-4 border-ember-500 bg-ink-900/5 px-3 py-2 text-sm italic leading-relaxed text-ink-600">
                      &ldquo;{def.example}&rdquo;
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </motion.section>
      ))}
    </motion.article>
  );
}

/* ───────────── Audio playback button ───────────── */

function AudioButton({ word, audioUrl }: { word: string; audioUrl?: string }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const { toast } = useToast();

  const play = useCallback(() => {
    if (isPlaying) return;

    if (!('speechSynthesis' in window)) {
      if (audioUrl) {
        const audio = new Audio(audioUrl);
        audio.onplaying = () => setIsPlaying(true);
        audio.onended = () => setIsPlaying(false);
        audio.onerror = () => {
          setIsPlaying(false);
          toast.error('Audio unavailable', 'Failed to play the pronunciation audio.');
        };
        audio.play().catch(() => {
          setIsPlaying(false);
          toast.error('Audio unavailable', 'Failed to play the pronunciation audio.');
        });
        return;
      }
      toast.error('Audio unavailable', 'Text-to-speech is not supported in this browser.');
      return;
    }

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(word);

    // Try to find an English voice
    const voices = window.speechSynthesis.getVoices();
    const enVoice = voices.find(
      (v) => v.lang === 'en-US' || v.lang === 'en-GB' || v.lang.startsWith('en-')
    );
    if (enVoice) {
      utterance.voice = enVoice;
    } else {
      utterance.lang = 'en-US';
    }

    utterance.onstart = () => setIsPlaying(true);
    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = () => setIsPlaying(false);

    window.speechSynthesis.speak(utterance);
  }, [word, audioUrl, isPlaying, toast]);

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
    };
  }, []);

  return (
    <button
      onClick={play}
      className={cn(
        'dx-round flex h-14 w-14 flex-shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember-500/40',
        isPlaying
          ? 'animate-pulse bg-ember-50 text-ember-600/70'
          : 'bg-ember-50 text-ember-600 hover:bg-ember-50/70 active:bg-ember-50'
      )}
      aria-label="Play pronunciation"
      type="button"
    >
      <Volume2 size={24} strokeWidth={2.5} aria-hidden="true" />
    </button>
  );
}