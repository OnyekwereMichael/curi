/** The device's own voice: Nigerian English where the device has it, British English otherwise. */
export function say(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voices = synth.getVoices();
  const voice = ['en-NG', 'en-GB'].map((lang) => voices.find((v) => v.lang.replace('_', '-') === lang)).find(Boolean);
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? 'en-NG';
  u.rate = 0.85;
  synth.speak(u);
}
