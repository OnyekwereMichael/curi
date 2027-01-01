import { supabase } from '../lib/superbase';
import { functionErrorBody } from './functionError';

export interface TalkMessage {
  role: 'user' | 'assistant';
  text: string;
  /** A correction of this message, if it had a clear mistake. */
  tip?: string;
}

export interface TalkReview {
  /** Out of 100, for Goal Pack challenges only. */
  score?: number;
  praise: string;
  mistakes: { said: string; better: string; why: string }[];
  words: { word: string; meaning: string }[];
}

export interface TalkConversation {
  id: string;
  scenario: string;
  title: string;
  opening: string;
  words: string[];
  messages: TalkMessage[];
  turnsLeft: number;
  review: TalkReview | null;
}

export interface TalkAllowance {
  plus: boolean;
  used: number;
  limit: number;
}

export interface TalkStatus extends TalkAllowance {
  scenarios: { key: string; title: string }[];
  open: TalkConversation | null;
}

type Turn = TalkAllowance & { conversation: TalkConversation };

async function call<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('talk-with-curi', { body });
  const message = error ? (await functionErrorBody(error))?.error ?? error.message : null;
  if (message) throw new Error(message);
  return data as T;
}

export const getTalkStatus = () => call<TalkStatus>({ action: 'status' });
export const startTalk = (scenario: string) => call<Turn>({ action: 'start', scenario });
export const startOwnTalk = (situation: string) => call<Turn>({ action: 'start', situation });
export interface Challenge {
  pack: string;
  stage: 'first' | 'final';
}
export const startChallenge = (challenge: Challenge) => call<Turn>({ action: 'start', challenge });
export const replyTalk = (id: string, message: string) => call<Turn>({ action: 'reply', id, message });
export const finishTalk = (id: string) => call<Turn>({ action: 'finish', id });
