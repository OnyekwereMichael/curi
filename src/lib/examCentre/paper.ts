import { BANK, type Row } from '../exam/bank';
import { shuffled } from '../shuffle';
import { biology } from './biology';
import { economics } from './economics';
import { government } from './government';
import { maths } from './maths';

export type SubjectKey = 'english' | 'maths' | 'biology' | 'economics' | 'government';

export const SUBJECTS: { key: SubjectKey; name: string; topics: Record<string, Row[]> }[] = [
  { key: 'english', name: 'Use of English', topics: { 'Similar meanings': BANK.similar, Opposites: BANK.opposite, 'Fill the gap': BANK.gap, Idioms: BANK.idiom } },
  { key: 'maths', name: 'Mathematics', topics: maths },
  { key: 'biology', name: 'Biology', topics: biology },
  { key: 'economics', name: 'Economics', topics: economics },
  { key: 'government', name: 'Government', topics: government },
];

export const PER_SUBJECT = 40;
export const MINUTES_PER_SUBJECT = 30;
export const MOST_SUBJECTS = 4;

export interface Question {
  subject: SubjectKey;
  topic: string;
  row: Row;
  /** The four options in the order shown, fixed for the whole paper. */
  options: string[];
}

/** One paper, kept on the device so that closing the app does not lose it. */
export interface Attempt {
  questions: Question[];
  answers: (string | null)[];
  endsAt: number;
  finishedAt: number | null;
}

export const subjectName = (key: SubjectKey) => SUBJECTS.find((s) => s.key === key)!.name;

/** An equal share from every topic, so each paper covers the whole subject. */
export function newAttempt(keys: SubjectKey[], now = Date.now()): Attempt {
  const questions = keys.flatMap((key) => {
    const topics = Object.entries(SUBJECTS.find((s) => s.key === key)!.topics);
    const share = Math.floor(PER_SUBJECT / topics.length);
    return topics.flatMap(([topic, rows]) =>
      shuffled(rows).slice(0, share).map((row) => ({ subject: key, topic, row, options: shuffled(row.slice(1, 5)) })));
  });
  return { questions, answers: questions.map(() => null), endsAt: now + keys.length * MINUTES_PER_SUBJECT * 60_000, finishedAt: null };
}

export interface Tally { right: number; of: number }

export interface Result {
  at: number;
  subjects: Partial<Record<SubjectKey, Tally>>;
  /** Topics under half right, worst first. */
  weak: { subject: SubjectKey; topic: string; right: number; of: number }[];
}

export function mark({ questions, answers, finishedAt }: Attempt): Result {
  const subjects: Result['subjects'] = {};
  const topics = new Map<string, Result['weak'][number]>();
  questions.forEach((q, i) => {
    const right = answers[i] === q.row[1] ? 1 : 0;
    const subject = (subjects[q.subject] ??= { right: 0, of: 0 });
    const id = `${q.subject}:${q.topic}`;
    const topic = topics.get(id) ?? { subject: q.subject, topic: q.topic, right: 0, of: 0 };
    topics.set(id, topic);
    for (const tally of [subject, topic]) {
      tally.right += right;
      tally.of += 1;
    }
  });
  const weak = [...topics.values()].filter((t) => t.right * 2 < t.of).sort((a, b) => a.right / a.of - b.right / b.of);
  return { at: finishedAt ?? Date.now(), subjects, weak };
}

// ─── saved on the device ───

const read = <T,>(key: string, none: T): T => {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? 'null') as T) ?? none;
  } catch {
    return none;
  }
};

const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or private browsing: the paper still works until the screen is closed.
  }
};

export const readAttempt = (userId: string) => read<Attempt | null>(`curi_exam_paper_${userId}`, null);
export const saveAttempt = (userId: string, attempt: Attempt) => write(`curi_exam_paper_${userId}`, attempt);
export const readResults = (userId: string) => read<Result[]>(`curi_exam_results_${userId}`, []);
export const saveResults = (userId: string, results: Result[]) => write(`curi_exam_results_${userId}`, results);
