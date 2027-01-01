import { Baby, CalendarDays, Camera, ClipboardCheck, Lightbulb, ScrollText, Users } from 'lucide-react';
import { TIER_RANK, type Tier } from './planConfig';

/** The paid features. The menu, the paywall and the membership page are all built from this list. */
export const FEATURES = [
  { id: 'snap', tier: 'plus', to: '/snap', tab: 'Snap & Quiz', title: 'Make-a-Quiz with Snap & Understand', icon: Camera,
    body: 'Photograph your notes to have them explained, quizzed and turned into flashcards. Up to 5 pages a day.' },
  { id: 'plan', tier: 'plus', to: '/plan', tab: 'Study Plan', title: 'My Study Plan', icon: CalendarDays,
    body: 'Set a goal and a date, and Curi tells you what to practise each day.' },
  { id: 'jamb', tier: 'pro', to: '/jamb', tab: 'JAMB Prep', title: 'JAMB exam prep and certificate', icon: ScrollText,
    body: 'Use of English lessons, timed papers, a report on your weak areas and a Curi certificate.' },
  { id: 'exams', tier: 'pro', to: '/exams', tab: 'Exam Centre', title: 'All-Subject Exam Centre', icon: ClipboardCheck,
    body: 'Timed mock exams in Maths, Biology, Economics and Government, with your weak topics.' },
  { id: 'tutor', tier: 'max', to: '/tutor', tab: 'Curi Tutor', title: 'Curi Tutor', icon: Lightbulb,
    body: 'An AI teacher for any school subject, step by step. Up to 20 questions a day.' },
  { id: 'kids', tier: 'max', to: '/kids', tab: 'Curi Kids', title: 'Curi Kids and parent dashboard', icon: Baby,
    body: 'Picture words, games and letter tracing for ages 6 to 12, with parent progress and time limits.' },
  { id: 'family', tier: 'max', to: '/family', tab: 'Family Seats', title: 'Four seats', icon: Users,
    body: 'Four people on one plan, each with their own account and streak. Daily AI limits are shared.' },
] as const satisfies readonly { id: string; tier: Tier; to: string; tab: string; title: string; body: string; icon: unknown }[];

export type FeatureId = (typeof FEATURES)[number]['id'];

export const TIER_NAMES: Record<Tier, string> = { plus: 'Plus', pro: 'Pro', max: 'Max' };

export const feature = (id: FeatureId) => FEATURES.find((f) => f.id === id)!;

/** A higher plan includes everything below it. */
export const includes = (held: Tier | null, needed: Tier) => !!held && TIER_RANK[held] >= TIER_RANK[needed];

export const featuresIn = (tier: Tier) => FEATURES.filter((f) => includes(tier, f.tier));
