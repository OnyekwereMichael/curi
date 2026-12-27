import { useState, useEffect, useCallback, useRef } from 'react';

import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/superbase';
import { shippedRecording, speak } from '../lib/pronounce';
import { useToast } from './ui/Toast';

/** Known-state and pronunciation for a word card. Saving to Review lives in hooks/useSaveWord. */
export function useWordCardInteractions(wordId: string, audioUrl?: string, word?: string) {
  const { user } = useAuth();
  const [isKnown, setIsKnown] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stopSpeech = useRef<(() => void) | null>(null);
  const { showToast } = useToast();

  // Load this word's existing known state whenever the word changes.
  useEffect(() => {
    setIsPlaying(false);

    if (!user || !wordId) {
      setIsKnown(false);
      return;
    }

    let cancelled = false;

    async function loadInitialState() {
      const { data, error } = await supabase
        .from('user_word_progress')
        .select('marked_known')
        .eq('user_id', user?.id)
        .eq('word_id', wordId)
        .maybeSingle();

      if (cancelled) return;

      if (error) {
        console.error('Failed to load word progress state:', error.message);
        return;
      }

      setIsKnown(data?.marked_known ?? false);
    }

    loadInitialState();

    return () => {
      cancelled = true;
    };
  }, [wordId, user]);

  // "Known" is earned through a server-graded check (LearnCheckModal); the client can no longer set it.
  const markKnownLocal = useCallback(() => setIsKnown(true), []);

  const sayIt = useCallback(() => {
    if (!word) return setIsPlaying(false);
    stopSpeech.current = speak(word, (heard) => {
      setIsPlaying(false);
      if (!heard) showToast("Couldn't play the sound. Check your media volume and try again.", { type: 'error' });
    });
  }, [word, showToast]);

  const play = useCallback(() => {
    if (isPlaying) return;
    setIsPlaying(true);

    const url = audioUrl || (word ? shippedRecording(word) : null);
    if (!url) return sayIt();

    const audio = new Audio(url);
    audioRef.current = audio;
    let fellBack = false;
    const fallBack = () => {
      if (fellBack) return;
      fellBack = true;
      console.warn('Could not play pronunciation audio for word:', wordId);
      sayIt();
    };
    audio.onended = () => setIsPlaying(false);
    audio.onerror = fallBack;
    audio.play().catch(fallBack);
  }, [audioUrl, isPlaying, sayIt, word, wordId]);

  // Stop playback if the component unmounts mid-play (e.g. navigating away)
  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      stopSpeech.current?.();
    };
  }, []);

  return { isKnown, isPlaying, markKnownLocal, play };
}