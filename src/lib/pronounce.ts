/**
 * Saying a word aloud. A recording is far more reliable on phones than the device's text-to-speech, so the
 * order is: the word's own audio file, then a recording shipped with the app, then speech.
 */
import shipped from './wordAudio.generated.json';

const SHIPPED = new Set(shipped);

/** A recording from public/word-audio, for words that have no audio file of their own. */
export function shippedRecording(word: string): string | null {
  const key = word.trim().toLowerCase();
  return SHIPPED.has(key) ? `/word-audio/${key}.mp3` : null;
}

/** Speaks with the device's voice. `onDone(false)` means nothing was heard. Returns a function that stops it. */
export function speak(word: string, onDone: (heard: boolean) => void): () => void {
  const synth = window.speechSynthesis;
  if (!synth) {
    onDone(false);
    return () => {};
  }
  let settled = false;
  const finish = (heard: boolean) => {
    if (settled) return;
    settled = true;
    window.clearTimeout(watchdog);
    onDone(heard);
  };
  const utterance = new SpeechSynthesisUtterance(word);
  // No voice is chosen by hand: on Android the first "English" voice listed is often one that can't play.
  utterance.lang = 'en-US';
  utterance.rate = 0.9;
  utterance.onstart = () => window.clearTimeout(watchdog);
  utterance.onend = () => finish(true);
  utterance.onerror = () => finish(false);
  // Some phones drop the request without any event, which used to leave the button stuck.
  const watchdog = window.setTimeout(() => finish(false), 3000);
  // Calling cancel() when nothing is playing makes Android Chrome swallow the next speak().
  if (synth.speaking || synth.pending) synth.cancel();
  synth.resume();
  synth.speak(utterance);
  return () => {
    settled = true;
    window.clearTimeout(watchdog);
    synth.cancel();
  };
}
