import React from 'react';
import { AbsoluteFill, Audio, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont as loadInterTight } from '@remotion/google-fonts/InterTight';
import { COLORS } from './brand';

/**
 * "Curi, kinetic type": a 1:1 structural replica of a reference reel (frame timings measured from the source).
 *
 *   hook (silent macro push-in)  ->  white card  ->  SIDE PUSH  ->  accent card  ->  DROP-DOWN  ->  white card
 *   ->  right-to-left TEXT WIPES between single words  ->  3-stripe CURTAIN  ->  accent word  ->  DROP-DOWN
 *   ->  black card  ->  CURTAIN  ->  white closer  ->  (added) CURTAIN -> end card
 *
 * Only the words, the accent colour and the hook visual differ from the reference.
 * 1080x1920, 30fps.
 */

const W = 1080;
const H = 1920;
const { fontFamily: FONT } = loadInterTight('normal', { weights: ['300', '400', '700', '800'], subsets: ['latin'] });

/* ---------- palette (swap `accent` to re-skin the whole piece) ---------- */
const WHITE = '#FFFFFF';
const BLACK = '#050505';
const ACCENT = COLORS.emberBright; // reference uses a sky blue here
const ACCENT_TEXT = '#0B0B0B';
const STRIPES = [ACCENT, '#F2795C', '#F8B09C']; // curtain: lead, middle, trailing

/* ---------- typography, calibrated against the reference at 1080 wide ---------- */
const LEFT = 112; // text column left edge
const SIZE = 196; // font size for both weights (matched to the reference's glyph widths)
const PITCH = 225; // line pitch
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/* ---------- scene content ---------- */
type SceneKind = 'hook' | 'text' | 'end';
type SceneDef = { id: string; kind: SceneKind; bg: string; fg: string; weight: 300 | 700 | 800; lines?: string[]; left?: number; pop?: boolean };

const SCENES: SceneDef[] = [
  { id: 'hook', kind: 'hook', bg: COLORS.paper, fg: COLORS.ink, weight: 300 },
  { id: 'w1', kind: 'text', bg: WHITE, fg: '#000', weight: 300, lines: ["You're", 'curious', 'by nature.'], pop: true },
  { id: 'a1', kind: 'text', bg: ACCENT, fg: ACCENT_TEXT, weight: 300, lines: ['Not a', 'scroller.'] },
  { id: 'w2', kind: 'text', bg: WHITE, fg: '#000', weight: 300, lines: ['You', 'should be', 'growing...'] },
  { id: 'sell', kind: 'text', bg: WHITE, fg: '#000', weight: 800, lines: ['Learning.'] },
  { id: 'prod', kind: 'text', bg: WHITE, fg: '#000', weight: 800, lines: ['Playing.'] },
  { id: 'win', kind: 'text', bg: ACCENT, fg: ACCENT_TEXT, weight: 800, lines: ['Winning.'], left: 96 },
  { id: 'blk', kind: 'text', bg: BLACK, fg: '#FFF', weight: 300, lines: ['Not', 'wasting', 'time.'] },
  { id: 'fin', kind: 'text', bg: WHITE, fg: '#000', weight: 300, lines: ['Let Curi', 'feed your', 'curiosity.'] },
  { id: 'end', kind: 'end', bg: ACCENT, fg: '#fff', weight: 800 },
];

/* ---------- transitions: S[i] -> S[i+1]; frames measured from the reference at 30fps ---------- */
type TType = 'cut' | 'push' | 'drop' | 'wipe' | 'curtain';
const TRANS: { type: TType; s: number; d: number }[] = [
  { type: 'cut', s: 136, d: 0 }, // hook -> w1
  { type: 'push', s: 158, d: 6 }, // w1 -> a1
  { type: 'drop', s: 185, d: 12 }, // a1 -> w2
  { type: 'wipe', s: 218, d: 10 }, // w2 -> sell
  { type: 'wipe', s: 245, d: 12 }, // sell -> prod
  { type: 'curtain', s: 266, d: 14 }, // prod -> win
  { type: 'drop', s: 292, d: 13 }, // win -> blk
  { type: 'curtain', s: 319, d: 14 }, // blk -> fin
  { type: 'curtain', s: 378, d: 14 }, // fin -> end (added: the reference's last 4s is the platform outro)
];
export const KINETIC_FRAMES = 478;

/* ---------- a single text card ---------- */
function TextCard({ def, local }: { def: SceneDef; local: number }) {
  const lines = def.lines ?? [];
  const bold = def.weight >= 700;
  // the first card "settles" from a slightly larger size over its first frames, as in the reference
  const settle = def.pop ? interpolate(local, [0, 7], [1.13, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) }) : 1;
  return (
    <AbsoluteFill style={{ background: def.bg }}>
      <div
        style={{
          position: 'absolute', left: def.left ?? LEFT, right: 0, top: H / 2 - (lines.length * PITCH) / 2, height: lines.length * PITCH,
          transform: `scale(${settle})`, transformOrigin: `${(def.left ?? LEFT) + 200}px 50%`,
          fontFamily: FONT, fontWeight: def.weight, fontSize: SIZE, lineHeight: `${PITCH}px`, letterSpacing: bold ? -SIZE * 0.045 : -SIZE * 0.028, color: def.fg, whiteSpace: 'pre',
        }}
      >
        {lines.map((l, i) => <div key={i}>{l}</div>)}
      </div>
    </AbsoluteFill>
  );
}

/* ---------- HOOK: slow macro push-in on the real app, standing in for the reference's product close-up ---------- */
function Hook({ f }: { f: number }) {
  const t = clamp(f / 136, 0, 1);
  const e = Easing.inOut(Easing.cubic)(t);
  const IMG_W = 1170, IMG_H = 2532, k = W / IMG_W; // screenshot fitted to width
  // camera: wide on the whole card -> tight on the word, with a small handheld sway
  const s = interpolate(e, [0, 1], [1.1, 1.85]);
  const cx = interpolate(e, [0, 1], [585, 400]);
  const cy = interpolate(e, [0, 1], [820, 660]);
  const sway = Math.sin(f / 19) * 5 * (1 - e * 0.4);
  const rot = interpolate(e, [0, 1], [-1.4, 0.4]) + Math.sin(f / 23) * 0.25;
  const tx = W / 2 - s * k * cx + sway;
  const ty = H * 0.46 - s * k * cy + Math.cos(f / 17) * 4;
  return (
    <AbsoluteFill style={{ background: COLORS.paper, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `rotate(${rot}deg) scale(1.04)` }}>
        <Img src={staticFile('screenshots/14-learn-word.png')} style={{ position: 'absolute', left: 0, top: 0, width: IMG_W * k, height: IMG_H * k, transformOrigin: '0 0', transform: `translate(${tx}px, ${ty}px) scale(${s})` }} />
      </div>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(18,25,31,.18) 100%)' }} />
    </AbsoluteFill>
  );
}

/* ---------- END CARD ---------- */
function EndCard({ local }: { local: number }) {
  const { fps } = useVideoConfig();
  const sp = (d: number, damping = 14) => spring({ frame: local - d, fps, config: { damping, stiffness: 150 } });
  const logo = sp(2, 10), word = sp(8, 12), tag = sp(18), url = sp(30);
  const rise = (v: number) => ({ opacity: clamp(v * 1.6, 0, 1), transform: `translateY(${(1 - v) * 40}px)` });
  return (
    <AbsoluteFill style={{ background: ACCENT, fontFamily: FONT }}>
      <div style={{ position: 'absolute', left: LEFT, top: 470, width: 240, height: 240, borderRadius: 54, overflow: 'hidden', background: '#fff', boxShadow: '0 22px 60px rgba(0,0,0,.22)', transform: `scale(${logo}) rotate(${(1 - logo) * -12}deg)`, transformOrigin: '0 100%' }}>
        <Img src={staticFile('curi-icon.png')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
      <div style={{ position: 'absolute', left: LEFT, top: 760, fontWeight: 800, fontSize: 300, lineHeight: 1, letterSpacing: -300 * 0.05, color: '#fff', ...rise(word) }}>Curi.</div>
      <div style={{ position: 'absolute', left: LEFT, top: 1090, fontWeight: 300, fontSize: 92, lineHeight: 1.15, letterSpacing: -92 * 0.02, color: ACCENT_TEXT, ...rise(tag) }}>
        Curiosity, daily.
      </div>
      <div style={{ position: 'absolute', left: LEFT, top: 1290, opacity: url, transform: `scale(${0.86 + url * 0.14})`, transformOrigin: '0 50%' }}>
        <span style={{ display: 'inline-block', background: '#0B0B0B', color: '#fff', fontWeight: 700, fontSize: 56, letterSpacing: -1, padding: '26px 54px', borderRadius: 999 }}>trycuri.app</span>
      </div>
    </AbsoluteFill>
  );
}

function renderScene(def: SceneDef, local: number) {
  if (def.kind === 'hook') return <Hook f={local} />;
  if (def.kind === 'end') return <EndCard local={local} />;
  return <TextCard def={def} local={local} />;
}

/* ---------- 3-stripe curtain: sweeps right -> left; the old card is hidden behind its lead edge, the new one is revealed behind its tail ---------- */
const CURTAIN_W = 1.4 * W;
function curtainLefts(p: number, d: number) {
  const ease = Easing.bezier(0.65, 0, 0.35, 1);
  const stagger = 2.5;
  const travel = d - stagger * 2;
  return STRIPES.map((_, i) => {
    const q = ease(clamp((p * d - i * stagger) / travel, 0, 1));
    return W - q * (W + CURTAIN_W);
  });
}

export const KineticScene: React.FC<{ frame: number }> = ({ frame }) => {
  // which transition are we in / after?
  let idx = -1;
  for (let i = 0; i < TRANS.length; i++) if (frame >= TRANS[i].s) idx = i;
  const tr = idx >= 0 ? TRANS[idx] : null;
  const inTrans = tr && tr.d > 0 && frame < tr.s + tr.d;

  const sceneStart = (i: number) => (i === 0 ? 0 : TRANS[i - 1].s + TRANS[i - 1].d);
  if (!tr || !inTrans) {
    const si = idx + 1; // settled scene index
    return <AbsoluteFill>{renderScene(SCENES[si], frame - sceneStart(si))}</AbsoluteFill>;
  }

  const A = SCENES[idx];
  const B = SCENES[idx + 1];
  const p = (frame - tr.s) / tr.d;
  const aLocal = frame - sceneStart(idx);
  const bLocal = frame - tr.s; // incoming card animates from the moment it enters
  const a = renderScene(A, aLocal);
  const b = renderScene(B, bLocal);

  if (tr.type === 'push') {
    const e = Easing.inOut(Easing.cubic)(p);
    return (
      <AbsoluteFill>
        <AbsoluteFill style={{ transform: `translateX(${-W * e}px)` }}>{a}</AbsoluteFill>
        <AbsoluteFill style={{ transform: `translateX(${W * (1 - e)}px)` }}>{b}</AbsoluteFill>
      </AbsoluteFill>
    );
  }
  if (tr.type === 'drop') {
    const e = Easing.out(Easing.cubic)(p);
    return (
      <AbsoluteFill>
        {a}
        <AbsoluteFill style={{ transform: `translateY(${-H * (1 - e)}px)` }}>{b}</AbsoluteFill>
      </AbsoluteFill>
    );
  }
  if (tr.type === 'wipe') {
    const e = Easing.out(Easing.quad)(p);
    const edge = W * (1 - e);
    return (
      <AbsoluteFill>
        {a}
        <AbsoluteFill style={{ clipPath: `inset(0px 0px 0px ${edge}px)` }}>{b}</AbsoluteFill>
      </AbsoluteFill>
    );
  }
  // curtain
  const lefts = curtainLefts(p, tr.d);
  const oldVisibleW = clamp(lefts[0], 0, W);
  return (
    <AbsoluteFill>
      {b}
      <AbsoluteFill style={{ clipPath: `inset(0px ${W - oldVisibleW}px 0px 0px)` }}>{a}</AbsoluteFill>
      {STRIPES.map((c, i) => (
        <div key={i} style={{ position: 'absolute', top: 0, height: H, left: lefts[i], width: CURTAIN_W, background: c }} />
      ))}
    </AbsoluteFill>
  );
};

export const CuriKinetic: React.FC = () => {
  const frame = useCurrentFrame();
  const fadeOut = interpolate(frame, [KINETIC_FRAMES - 30, KINETIC_FRAMES], [1, 0], { extrapolateLeft: 'clamp' });
  return (
    <AbsoluteFill style={{ background: WHITE, overflow: 'hidden' }}>
      <Audio src={staticFile('audio/curi-tour-music.wav')} volume={0.32 * fadeOut} />
      <Audio src={staticFile('audio/curi-kinetic-sfx.wav')} />
      <KineticScene frame={frame} />
    </AbsoluteFill>
  );
};
