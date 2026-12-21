import React from 'react';
import { AbsoluteFill, Audio, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, FONTS } from './brand';

/**
 * "100 users" celebration.
 *   CuriMilestone      1080x1920 video, 30fps, 330 frames (11s)
 *   CuriMilestonePost  1080x1350 still for the feed
 *
 * Video beats: night card, counter races 0 -> 100, ember circle-wipe + confetti burst on the hit,
 * "100 curious minds" lines, thank-you card with avatars, end card.
 */

export const MILESTONE_FRAMES = 330;
const W = 1080;
const H = 1920;
const HIT = 84; // frame the counter lands on 100
const COUNT_START = 14;
const THANKS = 178;
const END = 258;

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const rnd = (i: number, salt = 0) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const countValue = (f: number) => {
  const t = clamp((f - COUNT_START) / (HIT - COUNT_START), 0, 1);
  return Math.round(100 * (1 - Math.pow(1 - t, 3.2)));
};

const CONFETTI_COLORS = [COLORS.emberBright, '#F4B63F', COLORS.cream, '#F8B09C', COLORS.moss, '#FFFFFF'];

function Confetti({ since, cx, cy, count = 110, spread = 1 }: { since: number; cx: number; cy: number; count?: number; spread?: number }) {
  const frame = useCurrentFrame();
  const t = frame - since;
  if (t < 0) return null;
  return (
    <>
      {Array.from({ length: count }).map((_, i) => {
        const ang = rnd(i, 1) * Math.PI * 2;
        const sp = (10 + rnd(i, 2) * 30) * spread;
        const drag = 0.955 + rnd(i, 3) * 0.02;
        const dist = (sp * (1 - Math.pow(drag, t))) / (1 - drag);
        const x = cx + Math.cos(ang) * dist + Math.sin((t + i) / 7) * 6;
        const y = cy + Math.sin(ang) * dist + 0.5 * 0.55 * t * t - 40;
        const size = 14 + rnd(i, 4) * 22;
        const round = rnd(i, 5) > 0.6;
        const rot = rnd(i, 6) * 360 + t * (rnd(i, 7) - 0.5) * 22;
        const flip = Math.abs(Math.cos((t + i * 3) / 6));
        const op = interpolate(t, [70, 125], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        if (op <= 0) return null;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: size,
              height: round ? size : size * 0.45,
              borderRadius: round ? '50%' : 3,
              background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
              transform: `rotate(${rot}deg) scaleY(${0.25 + flip * 0.75})`,
              opacity: op,
            }}
          />
        );
      })}
    </>
  );
}

function Rings({ since, cx, cy, color }: { since: number; cx: number; cy: number; color: string }) {
  const frame = useCurrentFrame();
  return (
    <>
      {[0, 7, 14].map((d, i) => {
        const t = frame - since - d;
        if (t < 0 || t > 40) return null;
        const p = Easing.out(Easing.cubic)(t / 40);
        const r = 120 + p * 900;
        return <div key={i} style={{ position: 'absolute', left: cx - r, top: cy - r, width: r * 2, height: r * 2, borderRadius: '50%', border: `${10 - p * 8}px solid ${color}`, opacity: 1 - p }} />;
      })}
    </>
  );
}

const Avatar = ({ size, skin, shirt, hair, bg }: { size: number; skin: string; shirt: string; hair: string; bg: string }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={{ display: 'block' }}>
    <defs><clipPath id={`c${bg}${shirt}`}><circle cx="50" cy="50" r="50" /></clipPath></defs>
    <g clipPath={`url(#c${bg}${shirt})`}>
      <rect width="100" height="100" fill={bg} />
      <path d="M12 100 Q14 70 50 68 Q86 70 88 100Z" fill={shirt} />
      <rect x="43" y="54" width="14" height="16" rx="6" fill={skin} />
      <ellipse cx="50" cy="42" rx="19" ry="21" fill={skin} />
      <path d="M30 40 Q28 17 52 18 Q74 18 70 42 Q62 28 50 28 Q38 28 30 40Z" fill={hair} />
    </g>
  </svg>
);

const PEOPLE = [
  { skin: '#8D5A3B', shirt: COLORS.ember, hair: '#12191F', bg: '#FBE7DF' },
  { skin: '#F2B48C', shirt: '#2B3A67', hair: '#4A2E1F', bg: '#F5EBD0' },
  { skin: '#6B4128', shirt: COLORS.moss, hair: '#12191F', bg: '#E4EEE9' },
  { skin: '#E9A47C', shirt: COLORS.gold, hair: '#12191F', bg: '#FBE7DF' },
  { skin: '#A56B45', shirt: '#2B3A67', hair: '#12191F', bg: '#F5EBD0' },
  { skin: '#F2B48C', shirt: COLORS.emberBright, hair: '#7A4A2A', bg: '#E4EEE9' },
];

export const CuriMilestone: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const CX = W / 2;
  const CY = 800;

  const value = countValue(frame);
  const landed = frame >= HIT;

  // number pop on the hit
  const pop = spring({ frame: frame - HIT, fps, config: { damping: 9, stiffness: 160, mass: 0.7 } });
  const numScale = landed ? 0.86 + pop * 0.14 + Math.max(0, 1 - (frame - HIT) / 8) * 0.12 : 0.9 + (value / 100) * 0.1;
  const numIn = interpolate(frame, [0, 14], [0, 1], { extrapolateRight: 'clamp' });

  // ember circle wipe revealing the "hit" background
  const wipeP = Easing.inOut(Easing.cubic)(clamp((frame - HIT) / 16, 0, 1));
  const wipeR = wipeP * 2300;

  // thanks card slide-up
  const thanksP = Easing.out(Easing.cubic)(clamp((frame - THANKS) / 18, 0, 1));
  const endP = Easing.inOut(Easing.cubic)(clamp((frame - END) / 16, 0, 1));

  const lineIn = (start: number) => ({
    opacity: interpolate(frame, [start, start + 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    transform: `translateY(${interpolate(frame, [start, start + 14], [50, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })}px)`,
  });

  return (
    <AbsoluteFill style={{ background: COLORS.night, overflow: 'hidden', fontFamily: FONTS.ui }}>
      <Audio src={staticFile('audio/curi-milestone-sfx.wav')} />

      {/* soft glow behind the counter */}
      <div style={{ position: 'absolute', left: CX - 700, top: CY - 700, width: 1400, height: 1400, borderRadius: '50%', background: `radial-gradient(circle, ${COLORS.emberBright}${landed ? '00' : '38'} 0%, ${COLORS.emberBright}00 62%)`, opacity: numIn }} />

      {/* label above the counter */}
      <div style={{ position: 'absolute', top: 330, left: 0, right: 0, textAlign: 'center', color: COLORS.cream, opacity: (frame < HIT ? numIn * 0.7 : 0), fontWeight: 600, fontSize: 38, letterSpacing: 8, textTransform: 'uppercase' }}>
        Curi learners
      </div>

      {/* ember hit background */}
      <div style={{ position: 'absolute', left: CX - wipeR, top: CY - wipeR, width: wipeR * 2, height: wipeR * 2, borderRadius: '50%', background: COLORS.emberBright }} />

      <Rings since={HIT} cx={CX} cy={CY} color={COLORS.cream} />

      {/* the number */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: CY - 300, height: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `translateY(${landed ? -pop * 0 : 0}px) scale(${numScale})`, opacity: numIn }}>
        <div style={{ fontFamily: FONTS.display, fontWeight: 800, fontSize: 430, lineHeight: 1, letterSpacing: -16, color: COLORS.cream, fontVariantNumeric: 'tabular-nums', textShadow: landed ? '0 14px 0 rgba(0,0,0,.18)' : 'none' }}>
          {value}
        </div>
      </div>

      {/* lines after the hit */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1140, textAlign: 'center', color: '#fff' }}>
        <div style={{ ...lineIn(HIT + 14), fontWeight: 800, fontSize: 104, letterSpacing: -3, lineHeight: 1.05 }}>registered users.</div>
        <div style={{ ...lineIn(HIT + 34), fontWeight: 500, fontSize: 50, marginTop: 40, color: '#FFE6DD' }}>100 curious minds. And counting.</div>
      </div>

      <Confetti since={HIT} cx={CX} cy={CY} />
      <Confetti since={HIT + 6} cx={150} cy={1500} count={40} spread={0.8} />
      <Confetti since={HIT + 6} cx={930} cy={1500} count={40} spread={0.8} />

      {/* THANKS card */}
      <div style={{ position: 'absolute', inset: 0, background: COLORS.paper, transform: `translateY(${(1 - thanksP) * H}px)`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ display: 'flex', marginBottom: 90 }}>
          {PEOPLE.map((p, i) => {
            const s = spring({ frame: frame - THANKS - 14 - i * 4, fps, config: { damping: 11, stiffness: 150 } });
            return (
              <div key={i} style={{ marginLeft: i === 0 ? 0 : -26, transform: `scale(${s})`, border: `8px solid ${COLORS.paper}`, borderRadius: '50%', zIndex: 10 - i }}>
                <Avatar size={128} {...p} />
              </div>
            );
          })}
          <div style={{ marginLeft: -26, transform: `scale(${spring({ frame: frame - THANKS - 14 - 6 * 4, fps, config: { damping: 11, stiffness: 150 } })})`, width: 144, height: 144, borderRadius: '50%', border: `8px solid ${COLORS.paper}`, background: COLORS.ink, color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 46 }}>+94</div>
        </div>
        <div style={{ fontFamily: FONTS.display, fontWeight: 800, fontSize: 210, lineHeight: 0.98, letterSpacing: -6, color: COLORS.night, textAlign: 'center', opacity: interpolate(frame, [THANKS + 10, THANKS + 22], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) }}>
          Thank<br />you<span style={{ color: COLORS.ember }}>.</span>
        </div>
        <div style={{ ...lineIn(THANKS + 34), marginTop: 70, fontWeight: 500, fontSize: 48, color: COLORS.inkSoft, textAlign: 'center', lineHeight: 1.35 }}>
          Every one of you made this real.<br />Here's to the next <b style={{ color: COLORS.ember }}>1,000</b>.
        </div>
      </div>

      {/* END card */}
      <div style={{ position: 'absolute', inset: 0, background: COLORS.emberBright, clipPath: `circle(${endP * 1800}px at 50% 50%)`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ transform: `scale(${spring({ frame: frame - END - 10, fps, config: { damping: 12, stiffness: 140 } })})`, width: 300, height: 300, borderRadius: 68, background: '#fff', boxShadow: '0 30px 70px rgba(0,0,0,.25)', overflow: 'hidden' }}>
          <Img src={staticFile('curi-icon.png')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
        <div style={{ ...lineIn(END + 22), marginTop: 70, fontFamily: FONTS.display, fontWeight: 800, fontSize: 150, color: '#fff', letterSpacing: -4 }}>Curi</div>
        <div style={{ ...lineIn(END + 32), marginTop: 6, fontWeight: 500, fontSize: 46, color: '#FFE6DD', letterSpacing: 1 }}>learn a little, win weekly</div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* Feed post, 1080x1350                                                */
/* ------------------------------------------------------------------ */
export const CuriMilestonePost: React.FC = () => {
  const dots = Array.from({ length: 46 }).map((_, i) => {
    const x = rnd(i, 11) * 1080;
    const y = rnd(i, 12) * 1350;
    // keep the centre column clear for the headline
    const nearCenter = x > 170 && x < 910 && y > 330 && y < 1060;
    return nearCenter ? null : { x, y, i };
  }).filter(Boolean) as { x: number; y: number; i: number }[];

  return (
    <AbsoluteFill style={{ background: '#FBE9DF', fontFamily: FONTS.ui, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: -120, top: 560, fontFamily: FONTS.display, fontWeight: 800, fontSize: 560, lineHeight: 1, letterSpacing: -22, color: '#F3C9B6', opacity: 0.3 }}>Curi</div>

      {/* burst rays */}
      <svg width={1080} height={1350} style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: 28 }).map((_, i) => {
          const a = (i / 28) * Math.PI * 2;
          const r1 = 420, r2 = i % 2 ? 520 : 600;
          return <line key={i} x1={540 + Math.cos(a) * r1} y1={640 + Math.sin(a) * r1} x2={540 + Math.cos(a) * r2} y2={640 + Math.sin(a) * r2} stroke={COLORS.ember} strokeWidth={7} strokeLinecap="round" opacity={0.28} />;
        })}
      </svg>

      {/* confetti */}
      {dots.map(({ x, y, i }) => {
        const size = 16 + rnd(i, 13) * 24;
        const round = rnd(i, 14) > 0.55;
        return <div key={i} style={{ position: 'absolute', left: x, top: y, width: size, height: round ? size : size * 0.45, borderRadius: round ? '50%' : 4, background: CONFETTI_COLORS[i % CONFETTI_COLORS.length] === COLORS.cream || CONFETTI_COLORS[i % CONFETTI_COLORS.length] === '#FFFFFF' ? COLORS.gold : CONFETTI_COLORS[i % CONFETTI_COLORS.length], transform: `rotate(${rnd(i, 15) * 360}deg)`, opacity: 0.9 }} />;
      })}

      {/* logo */}
      <div style={{ position: 'absolute', left: 455, top: 70, width: 170, height: 170, borderRadius: 38, background: '#fff', boxShadow: '0 14px 40px rgba(199,59,32,.18)', overflow: 'hidden' }}>
        <Img src={staticFile('curi-icon.png')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>

      {/* tag */}
      <div style={{ position: 'absolute', top: 276, left: 0, right: 0, textAlign: 'center' }}>
        <span style={{ display: 'inline-block', background: COLORS.night, color: '#fff', fontWeight: 600, fontSize: 28, letterSpacing: 5, textTransform: 'uppercase', padding: '16px 34px', borderRadius: 999 }}>Milestone unlocked</span>
      </div>

      {/* the number */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 380, textAlign: 'center', fontFamily: FONTS.display, fontWeight: 800, fontSize: 440, lineHeight: 1, letterSpacing: -18, color: COLORS.ember, textShadow: `0 16px 0 ${COLORS.night}` }}>
        100
      </div>

      <div style={{ position: 'absolute', left: 0, right: 0, top: 960, textAlign: 'center', fontWeight: 800, fontSize: 96, letterSpacing: -3, color: COLORS.night, lineHeight: 1 }}>
        registered <span style={{ color: COLORS.ember }}>users.</span>
      </div>

      <div style={{ position: 'absolute', left: 0, right: 0, top: 1090, textAlign: 'center' }}>
        <span style={{ display: 'inline-block', background: COLORS.night, color: '#fff', fontWeight: 500, fontSize: 34, padding: '24px 44px', borderRadius: 30, boxShadow: `0 10px 0 ${COLORS.ember}` }}>Thank you for being curious.</span>
      </div>

      <div style={{ position: 'absolute', bottom: 46, left: 0, right: 0, textAlign: 'center', fontWeight: 500, fontSize: 28, color: '#7A5A4E', letterSpacing: 1 }}>curi · learn a little, win weekly</div>
    </AbsoluteFill>
  );
};
