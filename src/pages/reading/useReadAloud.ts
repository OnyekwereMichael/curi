import { useCallback, useEffect, useState } from 'react';

/** Reads text with the device's own voice: free, and nothing is sent anywhere by Curi. */
export function useReadAloud() {
  const [speaking, setSpeaking] = useState(false);
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const stop = useCallback(() => {
    if (supported) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [supported]);

  // Leaving the page must not leave a voice talking.
  useEffect(() => stop, [stop]);

  function read(parts: string[]) {
    window.speechSynthesis.cancel();
    // One sentence at a time: some browsers cut off long passages.
    const sentences = parts.flatMap((p) => p.match(/[^.!?]+[.!?]+["']?|[^.!?]+$/g) ?? [p]);
    sentences.forEach((sentence, i) => {
      const u = new SpeechSynthesisUtterance(sentence.trim());
      u.lang = 'en-NG';
      u.rate = 0.95;
      if (i === sentences.length - 1) u.onend = () => setSpeaking(false);
      u.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(u);
    });
    setSpeaking(true);
  }

  return { supported, speaking, read, stop };
}
