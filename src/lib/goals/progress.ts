import { WORDS_PER_DAY, type Pack, type Word } from './packs';

export const lagosDate = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos' }).format(now);

export const wordsForDay = (pack: Pack, day: number): Word[] =>
  pack.words.slice((day - 1) * WORDS_PER_DAY, day * WORDS_PER_DAY);

/** One new day per calendar day, so a pack builds a habit and is not finished in one sitting. */
export const canDoDay = (lastDoneOn: string | null, today = lagosDate()) => !lastDoneOn || lastDoneOn < today;

export const blank = ({ sentence, word }: Word) => sentence.replace(new RegExp(word, 'i'), '_____');

/** The answer plus two other words from the pack, in an order that stays the same for that day. */
export function gapOptions(pack: Pack, word: Word): string[] {
  const at = pack.words.indexOf(word);
  const options = [word, pack.words[(at + 7) % pack.words.length], pack.words[(at + 19) % pack.words.length]].map((w) => w.word);
  const shift = at % 3;
  return [...options.slice(shift), ...options.slice(0, shift)];
}
