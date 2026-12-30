import { supabase } from '../lib/superbase';

export interface SentenceCoachResult {
  ok: true;
  correct: boolean;
  feedback: string;
  rephrase: string;
  usedToday: number;
  dailyLimit: number;
}

export class SentenceCoachCapError extends Error {
  usedToday: number;
  dailyLimit: number;
  constructor(message: string, usedToday: number, dailyLimit: number) {
    super(message);
    this.usedToday = usedToday;
    this.dailyLimit = dailyLimit;
  }
}

export async function checkSentence(opts: { word: string; definition?: string; sentence: string }): Promise<SentenceCoachResult> {
  const { data, error } = await supabase.functions.invoke('ai-sentence-coach', { body: opts });
  const body = data as (SentenceCoachResult & { error?: string; usedToday?: number; dailyLimit?: number }) | null;
  if (body?.error) {
    if (typeof body.usedToday === 'number' && typeof body.dailyLimit === 'number') {
      throw new SentenceCoachCapError(body.error, body.usedToday, body.dailyLimit);
    }
    throw new Error(body.error);
  }
  if (error) throw new Error(error.message);
  return body as SentenceCoachResult;
}
