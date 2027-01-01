import { lagosDay } from '../realLife/daily';
import { BANK, type Kind, type Row } from './bank';

export const KINDS: { kind: Kind; label: string; ask: string; count: number }[] = [
  { kind: 'similar', label: 'Similar meanings', ask: 'Choose the word closest in meaning to the word in capitals.', count: 3 },
  { kind: 'opposite', label: 'Opposites', ask: 'Choose the opposite of the word in capitals.', count: 3 },
  { kind: 'gap', label: 'Filling gaps', ask: 'Choose the word that fills the gap.', count: 2 },
  { kind: 'idiom', label: 'Idioms', ask: 'What does this expression mean?', count: 2 },
];

export interface Question {
  kind: Kind;
  row: Row;
}

/** The same ten for everyone on a given Lagos day, moving on through the bank each day. */
export function todaysDrill(day = lagosDay()): Question[] {
  return KINDS.flatMap(({ kind, count }) =>
    Array.from({ length: count }, (_, i) => ({ kind, row: BANK[kind][(day * count + i) % BANK[kind].length] })),
  );
}

/** Monday of the week a date falls in. */
export function weekStart(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
