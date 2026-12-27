/** The voice that hurries the cook along. Silent when sounds or game voice are off, or the game is muted. */
import { arcade } from '../arcadeSound';
import { getGameVoicePref, getSoundsHapticsPref } from '../../services/localPrefs';

export type Line = 'next' | 'ok1' | 'ok2' | 'ok3' | 'bonus' | 'dup' | 'no' | 'hurry' | 'smoke' | 'full' | 'lose' | 'win';

let playing: HTMLAudioElement | null = null;

export function hush() {
  playing?.pause();
  playing = null;
}

export function shout(line: Line) {
  if (arcade.isMuted() || !getSoundsHapticsPref() || !getGameVoicePref()) return;
  hush();
  playing = new Audio(`/wordpot/voice/${line}.mp3`);
  void playing.play().catch(() => {}); // no tap yet, or the file is not cached offline
}
