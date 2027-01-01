import { supabase } from '../lib/superbase';
import { functionErrorBody } from './functionError';

export interface Lesson {
  subject: string;
  question: string;
  steps: string[];
  answer: string;
  practice: { question: string; answer: string; wrong: string[]; why: string } | null;
}

export async function askTutor(input: { text: string; image?: string }): Promise<Lesson> {
  const { data, error } = await supabase.functions.invoke('curi-tutor', { body: input });
  const message = error ? (await functionErrorBody(error))?.error ?? error.message : null;
  if (message) throw new Error(message);
  return data as Lesson;
}

const key = (userId: string) => `curi_tutor_${userId}`;
const KEEP = 5;

/** The last few lessons stay on this device, so they can be read again without asking again. */
export function savedLessons(userId: string): Lesson[] {
  try {
    return JSON.parse(localStorage.getItem(key(userId)) ?? '[]') as Lesson[];
  } catch {
    return [];
  }
}

export function rememberLesson(userId: string, lesson: Lesson): Lesson[] {
  const lessons = [lesson, ...savedLessons(userId)].slice(0, KEEP);
  try {
    localStorage.setItem(key(userId), JSON.stringify(lessons));
  } catch {
    // Storage full or private browsing: the lesson is still shown now.
  }
  return lessons;
}
