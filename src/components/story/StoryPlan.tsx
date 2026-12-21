import { useState } from 'react';
import { SegmentedControl } from '../ui/SegmentedControl';
import { cn } from '../../lib/utils';

/**
 * The build plan for Story Mode: pipeline, quality control, pricing, risks.
 * Content only. Costs are planning assumptions to be replaced by bake-off numbers.
 */

type Tab = 'pipeline' | 'quality' | 'pricing' | 'risks';

const TABS: { value: Tab; label: string }[] = [
  { value: 'pipeline', label: 'Pipeline' },
  { value: 'quality', label: 'Quality' },
  { value: 'pricing', label: 'Pricing' },
  { value: 'risks', label: 'Risks' },
];

const STAGES = [
  { n: 1, name: 'Script', who: 'Claude', note: 'Fact row + style template in, structured JSON out: 6 scenes with narration, on-screen text, visual prompt. The exact fact sentence is passed in separately.' },
  { n: 2, name: 'Script gate', who: 'Code + independent judge', note: 'Fact verbatim in reveal and recap, stated twice, last words are the fact. Claim audit against the fact contract. Up to 2 retries.' },
  { n: 3, name: 'Keyframes', who: 'Image model + character reference', note: 'One reference sheet per hero, one still per scene. A recurring cast (the otter first) solves consistency once.' },
  { n: 4, name: 'Clips', who: 'Image-to-video model', note: 'About 7 seconds each, one simple action per shot, run in parallel. Candidates: Veo, Kling, Runway, Seedance, Luma.' },
  { n: 5, name: 'Voice', who: 'Azure Speech or ElevenLabs', note: 'Word-level timestamps drive captions and the fact card. One unbroken narration take.' },
  { n: 6, name: 'Assemble', who: 'Remotion', note: 'Clips, audio, captions and the fact card rendered as real text, 1080×1920 MP4, on Lambda or Cloud Run.' },
  { n: 7, name: 'Video gate', who: 'STT + OCR + frame checks', note: 'Fact spoken, fact card text equals the claim, no garbled text, timing and format checks. Upload and notify.' },
];

const PHASES = [
  { phase: 'Phase 0', what: 'Vector storyboard player', status: 'Built (this page)' },
  { phase: 'Phase 1', what: 'AI stills with parallax and motion, plus voice', status: 'Cheapest and most reliable. Free-preview quality.' },
  { phase: 'Phase 2', what: 'Full image-to-video clips', status: 'Premium tier. Phase 1 is the fallback.' },
];

const QC_LAYERS = [
  { title: 'Fact contract', body: 'Exact claim, allowed claims, must-show terms. Only reviewed facts qualify. A corrected fact invalidates cached videos.' },
  { title: 'Script gate', body: 'Verbatim fact in reveal, on-screen text and recap. Stated at least twice, first before 60% of runtime. An independent judge maps every claim and implication to the allowed list.' },
  { title: 'Visual gate', body: 'Anything that carries the fact (the heart diagram, the fact card) is drawn by code. AI shots are checked for stray text, character drift and anatomy errors.' },
  { title: 'Audio and video gate', body: 'Transcribe the final audio and match the fact at 95% or better. OCR the fact card. Check caption sync, duration, format, black or frozen frames, loudness.' },
  { title: 'Humans, tiered', body: 'Pre-generated videos get a 40-second watch before publishing. On-demand videos pass automated gates, plus a Report button and a 10% spot audit.' },
];

const LADDER = ['Retry the stage (×2)', 'Stricter prompt', 'Phase 1 version', 'Plain fact card'];

const COSTS = [
  { item: 'Script and QC model calls', p1: '$0.02–0.10', p2: '$0.02–0.10' },
  { item: 'Keyframe images (6–8)', p1: '$0.05–0.40', p2: '$0.05–0.40' },
  { item: 'Video clips (about 42s)', p1: 'none', p2: '$2–10' },
  { item: 'Voice, render, storage', p1: '$0.05–0.30', p2: '$0.05–0.30' },
  { item: 'Retries', p1: '+20%', p2: '+30–50%' },
  { item: 'Total per video', p1: '≈ $0.30–1', p2: '≈ $3–12' },
];

const PRICING_POINTS = [
  { title: 'Charge for access, not generation', body: 'Videos are cached and shared, so a $5 video watched by 1,000 people costs half a cent each.' },
  { title: 'Plus: library and credits', body: 'Unlimited story library plus about 5 credits a month, no rollover. A Phase 1 video is 1 credit, Phase 2 is 3. Extra credit packs available.' },
  { title: 'Cache hit is free', body: 'If the fact and style already exist, it is instant and costs no credit. Failed QC refunds automatically.' },
  { title: 'Free tier', body: 'One full pre-made story a week, plus one free custom story in Phase 1 quality with a Curi watermark. The fact itself is never paywalled.' },
  { title: 'Local pricing', body: 'Price in naira with local payment methods. Check app-store and payment fees before setting the monthly price.' },
];

const RISKS = [
  { risk: 'Generation time', level: 'High', fix: 'Notify when ready, never a spinner. Pre-generate the daily fact. Serve cache first. Offer a faster Phase 1 version. Parallel clips with saved stages.' },
  { risk: 'Cost', level: 'High', fix: 'Daily spend ceiling with a 70% alert. Per-user caps, verified email, 2 retries max, free tier on cached or Phase 1 only. Track cost per video.' },
  { risk: 'Consistency', level: 'High', fix: 'Recurring cast, reference-conditioned keyframes, one action per shot, a visual gate, and a stills-with-motion fallback for failed clips.' },
  { risk: 'Licensing', level: 'Medium', fix: 'Read commercial terms per provider. Use licensed TTS, no voice cloning of real people.' },
  { risk: 'Provider dependency', level: 'Medium', fix: 'One adapter per stage, a second provider on the shortlist.' },
  { risk: 'Privacy', level: 'Medium', fix: 'Send only the fact text to providers. No names, emails or account data in prompts.' },
  { risk: 'Content safety', level: 'Medium', fix: 'Safety checks at script and keyframe gates, with age-appropriate rules in every style prompt.' },
  { risk: 'Trust', level: 'Medium', fix: 'Fact gates are hard fails. Label videos as AI-illustrated. Human review before pre-generated videos publish.' },
  { risk: 'Data and bandwidth', level: 'Medium', fix: '720p, streamed, lazy-loaded. Show the plain fact first.' },
  { risk: 'Accessibility', level: 'Low', fix: 'Captions always on, reduce-motion respected, plain-text fact beside every video.' },
];

const GO_NO_GO = [
  '8 of 10 videos pass QC within 2 retries',
  'Under about $5 per passing video, including retries',
  'A full video in under 6 minutes',
  'A reviewer would ship at least 7 of 10 without edits',
];

const LEVEL_TONE: Record<string, string> = {
  High: 'bg-ember-50 text-ember-700',
  Medium: 'bg-gold-50 text-gold-700',
  Low: 'bg-moss-50 text-moss-700',
};

function Card({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('rounded-card bg-surface border border-line shadow-card p-4', className)}>
      <p className="font-semibold text-ink-900 text-sm">{title}</p>
      <div className="mt-1 text-sm text-ink-600 leading-6">{children}</div>
    </div>
  );
}

export function StoryPlan() {
  const [tab, setTab] = useState<Tab>('pipeline');

  return (
    <div className="flex flex-col gap-5">
      <SegmentedControl aria-label="Build plan" value={tab} onChange={setTab} options={TABS} />

      {tab === 'pipeline' && (
        <div className="flex flex-col gap-5" role="tabpanel">
          <p className="text-sm text-ink-600 leading-6 max-w-3xl">
            <span className="font-bold text-ink-900">Principle:</span> AI draws the pictures. It never produces the fact. The fact is spoken by a voice model and printed by Remotion as real text.
            Stages are saved, so a failed clip retries alone. Videos are cached by fact, style, voice and version.
          </p>
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {STAGES.map((s) => (
              <li key={s.n} className="rounded-card bg-surface border border-line shadow-card p-4 flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-ember-50 text-ember-700 text-xs font-bold flex items-center justify-center">{s.n}</span>
                  <span className="font-semibold text-ink-900 text-sm">{s.name}</span>
                </div>
                <p className="text-xs font-bold text-moss-700">{s.who}</p>
                <p className="text-sm text-ink-600 leading-6">{s.note}</p>
              </li>
            ))}
          </ol>
          <div className="rounded-card border border-line overflow-hidden divide-y divide-line bg-surface">
            {PHASES.map((p) => (
              <div key={p.phase} className="grid sm:grid-cols-[90px_1fr_1fr] gap-1 sm:gap-4 px-4 py-3 text-sm">
                <span className="font-bold text-ink-900">{p.phase}</span>
                <span className="text-ink-900">{p.what}</span>
                <span className="text-ink-500">{p.status}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-ink-500">Expect about 3 to 6 minutes end to end, mostly clip generation. Pre-generate popular facts so most viewers never wait.</p>
        </div>
      )}

      {tab === 'quality' && (
        <div className="flex flex-col gap-5" role="tabpanel">
          <p className="text-sm text-ink-600 leading-6 max-w-3xl">
            <span className="font-bold text-ink-900">Rule:</span> the story may invent anything except facts about the real world. Fact gates are hard fails. Style problems are soft warnings.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {QC_LAYERS.map((l, i) => (
              <Card key={l.title} title={`${i + 1}. ${l.title}`}>{l.body}</Card>
            ))}
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-ink-500">When a gate fails</p>
            <ol className="mt-2 flex flex-wrap items-center gap-2 text-sm">
              {LADDER.map((s, i) => (
                <li key={s} className="flex items-center gap-2">
                  <span className="rounded-tag bg-ink-900/5 px-2.5 py-1 font-semibold text-ink-900">{s}</span>
                  {i < LADDER.length - 1 && <span className="text-ink-500" aria-hidden="true">→</span>}
                </li>
              ))}
            </ol>
            <p className="mt-2 text-xs text-ink-500">A video that fails a fact check never ships, and the credit is refunded.</p>
          </div>
        </div>
      )}

      {tab === 'pricing' && (
        <div className="flex flex-col gap-5" role="tabpanel">
          <div className="rounded-card border border-line overflow-hidden bg-surface">
            <div className="grid grid-cols-[1fr_90px_90px] sm:grid-cols-[1fr_130px_130px] gap-2 px-4 py-2 bg-ink-900/5 text-xs font-bold uppercase tracking-wider text-ink-500">
              <span>Cost per video</span>
              <span>Phase 1</span>
              <span>Phase 2</span>
            </div>
            <div className="divide-y divide-line">
              {COSTS.map((c, i) => (
                <div key={c.item} className={cn('grid grid-cols-[1fr_90px_90px] sm:grid-cols-[1fr_130px_130px] gap-2 px-4 py-2.5 text-sm', i === COSTS.length - 1 && 'font-bold text-ink-900 bg-gold-50')}>
                  <span>{c.item}</span>
                  <span className="font-utility">{c.p1}</span>
                  <span className="font-utility">{c.p2}</span>
                </div>
              ))}
            </div>
          </div>
          <p className="text-xs text-ink-500">Planning assumptions, not measured. No provider has been tested yet. Replace with real numbers after the bake-off.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {PRICING_POINTS.map((p) => (
              <Card key={p.title} title={p.title}>{p.body}</Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'risks' && (
        <div className="flex flex-col gap-5" role="tabpanel">
          <div className="rounded-card border border-line overflow-hidden divide-y divide-line bg-surface">
            {RISKS.map((r) => (
              <div key={r.risk} className="grid md:grid-cols-[170px_1fr] gap-1 md:gap-4 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-ink-900 text-sm">{r.risk}</span>
                  <span className={cn('rounded-tag px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide', LEVEL_TONE[r.level])}>{r.level}</span>
                </div>
                <p className="text-sm text-ink-600 leading-6">{r.fix}</p>
              </div>
            ))}
          </div>
          <div className="rounded-card bg-moss-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-moss-700">Go or no-go for Phase 2, after a 3-model bake-off</p>
            <ul className="mt-2 flex flex-col gap-1 text-sm text-ink-900 leading-6 list-disc pl-5">
              {GO_NO_GO.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-ink-600">If it misses these, stay on Phase 1. It still delivers the story-driven experience.</p>
          </div>
        </div>
      )}
    </div>
  );
}
