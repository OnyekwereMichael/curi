/** Speech to text using the browser's own recogniser. Free, but not every browser has one. */

export interface Recogniser {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export function getRecogniser(): (new () => Recogniser) | null {
  const w = window as unknown as { SpeechRecognition?: new () => Recogniser; webkitSpeechRecognition?: new () => Recogniser };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Adds what was heard after what is already in the box, within the box's limit. */
export const addSpoken = (current: string, heard: string, max: number) =>
  [current.trim(), heard.trim()].filter(Boolean).join(' ').slice(0, max);

export function dictationProblem(error: string): string | null {
  if (error === 'aborted') return null;
  if (error === 'not-allowed' || error === 'service-not-allowed') return 'Allow the microphone for this site, then try again.';
  if (error === 'no-speech') return "I didn't hear anything. Try again.";
  if (error === 'audio-capture') return 'No microphone was found.';
  if (error === 'network') return 'Speaking needs an internet connection.';
  return "That didn't work. Try again or type instead.";
}
