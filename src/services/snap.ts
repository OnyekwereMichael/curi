import { supabase } from '../lib/superbase';
import { functionErrorBody } from './functionError';

export interface StudyPage {
  title: string;
  paragraphs: string[];
  quiz: { question: string; answer: string; wrong: string[]; why: string }[];
  cards: { front: string; back: string }[];
}

async function call<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('snap-study', { body });
  const message = error ? (await functionErrorBody(error))?.error ?? error.message : null;
  if (message) throw new Error(message);
  return data as T;
}

export const makeStudyPage = (input: { text: string } | { image: string }) => call<StudyPage>({ action: 'make', ...input });

export const explainPassage = (passage: string) => call<{ explanation: string; example: string }>({ action: 'explain', passage });

const key = (userId: string) => `curi_snap_${userId}`;
const KEEP = 5;

/** The last few pages stay on this device, so a learner can come back without paying for them again. */
export function savedPages(userId: string): StudyPage[] {
  try {
    return JSON.parse(localStorage.getItem(key(userId)) ?? '[]') as StudyPage[];
  } catch {
    return [];
  }
}

export function rememberPage(userId: string, page: StudyPage): StudyPage[] {
  const pages = [page, ...savedPages(userId)].slice(0, KEEP);
  try {
    localStorage.setItem(key(userId), JSON.stringify(pages));
  } catch {
    // Storage full or private browsing: the page is still shown now.
  }
  return pages;
}

/** Phone photos are far larger than the AI needs; shrinking them saves data and money. */
export async function shrinkPhoto(file: File, longest = 1600): Promise<string> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, longest / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL('image/jpeg', 0.8);
}
