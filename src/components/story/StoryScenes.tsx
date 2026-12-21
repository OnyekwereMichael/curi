import { motion, useAnimationControls } from 'framer-motion';
import { useContext, useRef, type ReactNode, type KeyboardEvent, type MouseEvent } from 'react';
import { cueAt, type SceneId } from '../../lib/storyVideo';
import { GazeContext, SayContext } from './storyContext';

/**
 * Flat vector scenes for the Story Mode preview. One component per shot in
 * OCTOPUS_SCENES, drawn on a 360×640 (9:16) canvas. Each scene animates in on
 * mount; the player remounts a scene when the viewer seeks.
 *
 * Palette is deliberately small: deep teal water, one coral hero, one warm
 * red rival, gold for highlights. No gradients on characters, no outlines.
 */

const CORAL = '#EE7A5F';
const CORAL_DARK = '#D4593F';
const CORAL_LIGHT = '#F8B5A2';
const HEART = '#FF4F6E';
const GOLD = '#E3B95A';
const CRAB = '#C6452E';
const INK = '#1C2B3A';

const loop = (duration: number, delay = 0) => ({
  duration,
  delay,
  repeat: Infinity,
  ease: 'easeInOut' as const,
});

/** Makes a character or object tappable: it wobbles and says something. */
function Tap({ say, label, children }: { say: string[]; label: string; children: ReactNode }) {
  const sayIt = useContext(SayContext);
  const controls = useAnimationControls();
  const n = useRef(0);
  const fire = (e: MouseEvent | KeyboardEvent) => {
    sayIt?.(say[n.current++ % say.length], e.currentTarget as Element);
    void controls.start({ rotate: [0, -8, 8, -5, 0], scale: [1, 1.12, 0.96, 1], transition: { duration: 0.55 } });
  };
  return (
    <motion.g
      role="button"
      tabIndex={0}
      aria-label={label}
      animate={controls}
      whileTap={{ scale: 0.94 }}
      style={{ cursor: 'pointer', transformBox: 'fill-box', transformOrigin: 'center', outline: 'none' }}
      onClick={fire}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          fire(e);
        }
      }}
    >
      {children}
    </motion.g>
  );
}

/* ─── backdrop ─────────────────────────────────────────── */

type Tone = 'night' | 'day' | 'dim' | 'calm';
const TONES: Record<Tone, [string, string]> = {
  night: ['#0E2433', '#1F5560'],
  day: ['#6CC0BB', '#1F6A78'],
  dim: ['#08141C', '#13303B'],
  calm: ['#4E9FA8', '#1C5663'],
};

function Water({ id, tone, rays = true, children }: { id: string; tone: Tone; rays?: boolean; children?: ReactNode }) {
  const [top, bottom] = TONES[tone];
  return (
    <svg viewBox="0 0 360 640" className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-water`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
        <linearGradient id={`${id}-ray`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="360" height="640" fill={`url(#${id}-water)`} />
      {rays &&
        [40, 150, 250].map((x, i) => (
          <motion.polygon
            key={x}
            points={`${x},0 ${x + 46},0 ${x + 120},560 ${x - 20},560`}
            fill={`url(#${id}-ray)`}
            animate={{ opacity: [0.35, 0.8, 0.35] }}
            transition={loop(5 + i, i * 0.8)}
          />
        ))}
      {children}
    </svg>
  );
}

function Floor({ color = '#C9B58A', y = 540 }: { color?: string; y?: number }) {
  return (
    <g>
      <path d={`M0 ${y} Q 90 ${y - 22} 180 ${y - 8} T 360 ${y - 14} V 640 H 0Z`} fill={color} />
      <path d={`M0 ${y + 40} Q 120 ${y + 22} 230 ${y + 36} T 360 ${y + 30} V 640 H 0Z`} fill="#000" opacity="0.08" />
    </g>
  );
}

function Bubbles({ count = 9, seed = 1 }: { count?: number; seed?: number }) {
  return (
    <g fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.6">
      {Array.from({ length: count }, (_, i) => {
        const x = ((i * 67 + seed * 41) % 330) + 15;
        const r = 3 + ((i * 5 + seed) % 6);
        return (
          <motion.circle
            key={i}
            cx={x}
            r={r}
            initial={{ cy: 660 }}
            animate={{ cy: -20 }}
            transition={{ duration: 7 + (i % 4) * 1.6, repeat: Infinity, ease: 'linear', delay: -i * 1.3 }}
          />
        );
      })}
    </g>
  );
}

function Kelp({ x, h = 220, color = '#2F6F5B', delay = 0, y = 560 }: { x: number; h?: number; color?: string; delay?: number; y?: number }) {
  const a = `M${x} ${y} C ${x - 18} ${y - h * 0.35}, ${x + 18} ${y - h * 0.65}, ${x} ${y - h}`;
  const b = `M${x} ${y} C ${x + 18} ${y - h * 0.35}, ${x - 18} ${y - h * 0.65}, ${x} ${y - h}`;
  return (
    <motion.path
      initial={{ d: a }}
      fill="none"
      stroke={color}
      strokeWidth="11"
      strokeLinecap="round"
      animate={{ d: [a, b, a] }}
      transition={loop(4.5, delay)}
    />
  );
}

/* ─── characters ───────────────────────────────────────── */

function tentacle(i: number, flip: boolean) {
  const rootX = -42 + i * 12;
  const rootY = 38 + (1 - Math.abs(rootX) / 50) * 12;
  const tipX = rootX * 1.85 + (i % 2 ? 6 : -6);
  const tipY = 128 + (i % 3) * 9;
  const s = (i % 2 ? 1 : -1) * 15 * (flip ? -1 : 1);
  return `M${rootX} ${rootY} C ${rootX * 1.1 + s} ${rootY + 34}, ${tipX - s} ${tipY - 34}, ${tipX} ${tipY}`;
}

/** Pip, the hero. Drawn around (0,0) = middle of her head; ~125px tall without tentacles. */
function Pip({
  xray = false,
  rotate = 0,
  happy = false,
}: {
  xray?: boolean;
  rotate?: number;
  happy?: boolean;
}) {
  const gaze = useContext(GazeContext);
  return (
    <g transform={`rotate(${rotate})`}>
      {Array.from({ length: 8 }, (_, i) => (
        <motion.path
          key={i}
          initial={{ d: tentacle(i, false) }}
          fill="none"
          stroke={xray ? CORAL_LIGHT : CORAL}
          strokeOpacity={xray ? 0.55 : 1}
          strokeWidth="13"
          strokeLinecap="round"
          animate={{ d: [tentacle(i, false), tentacle(i, true), tentacle(i, false)] }}
          transition={loop(2.6 + (i % 3) * 0.4, i * 0.12)}
        />
      ))}
      <ellipse cx="0" cy="0" rx="56" ry="62" fill={xray ? CORAL_LIGHT : CORAL} fillOpacity={xray ? 0.5 : 1} />
      {!xray && (
        <>
          <ellipse cx="-4" cy="-34" rx="30" ry="18" fill={CORAL_LIGHT} opacity="0.45" />
          <circle cx="-30" cy="-30" r="4" fill={CORAL_DARK} opacity="0.55" />
          <circle cx="24" cy="-40" r="5" fill={CORAL_DARK} opacity="0.55" />
          <circle cx="38" cy="-14" r="3" fill={CORAL_DARK} opacity="0.55" />
        </>
      )}
      {/* eyes */}
      <g opacity={xray ? 0.45 : 1}>
        <ellipse cx="-21" cy="6" rx="12" ry="14" fill="#fff" />
        <ellipse cx="21" cy="6" rx="12" ry="14" fill="#fff" />
        <motion.g style={gaze ? { x: gaze.x, y: gaze.y } : undefined}>
        <motion.g
          animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
          transition={{ duration: 4, repeat: Infinity, times: [0, 0.9, 0.94, 0.98, 1] }}
          style={{ transformOrigin: '0px 8px', transformBox: 'fill-box' }}
        >
          <circle cx="-19" cy="9" r="6.5" fill={INK} />
          <circle cx="23" cy="9" r="6.5" fill={INK} />
          <circle cx="-17" cy="6.5" r="2.2" fill="#fff" />
          <circle cx="25" cy="6.5" r="2.2" fill="#fff" />
        </motion.g>
        </motion.g>
      </g>
      {/* cheeks + mouth */}
      {!xray && <circle cx="-38" cy="28" r="6" fill="#FF8E8E" opacity="0.5" />}
      {!xray && <circle cx="38" cy="28" r="6" fill="#FF8E8E" opacity="0.5" />}
      {xray ? null : happy ? (
        <path d="M-9 28 Q 0 42 9 28 Z" fill={INK} />
      ) : (
        <path d="M-8 30 Q 0 37 8 30" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      )}
    </g>
  );
}

function HeartShape({ x, y, size, delay = 0, beat = true }: { x: number; y: number; size: number; delay?: number; beat?: boolean }) {
  return (
    <motion.g
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 320, damping: 14, delay }}
      style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
    >
      <Tap say={['Thump!', 'Thump-thump!', 'Still going!']} label="Heart">
      <motion.g
        animate={beat ? { scale: [1, 1.18, 1, 1.12, 1] } : undefined}
        transition={{ duration: 1.1, repeat: Infinity, delay: delay + 0.4, times: [0, 0.15, 0.3, 0.45, 1] }}
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
      >
        <circle cx={x} cy={y} r={size * 1.15} fill={HEART} opacity="0.28" />
        <path
          transform={`translate(${x} ${y}) scale(${size / 7})`}
          d="M0 7 C -12 -1 -9 -11 0 -5 C 9 -11 12 -1 0 7Z"
          fill={HEART}
        />
      </motion.g>
      </Tap>
    </motion.g>
  );
}

function Rocco({ shadesDrop = false }: { shadesDrop?: boolean }) {
  const leg = (x: number, dir: number, d = 0) => (
    <motion.path
      d={`M${x} 18 q ${dir * 18} 4 ${dir * 24} 22`}
      fill="none"
      stroke={CRAB}
      strokeWidth="6"
      strokeLinecap="round"
      animate={{ y: [0, -3, 0] }}
      transition={loop(0.5, d)}
    />
  );
  return (
    <g>
      {leg(-30, -1)}
      {leg(-20, -1, 0.15)}
      {leg(30, 1, 0.1)}
      {leg(20, 1, 0.25)}
      {/* claws */}
      <path d="M-44 -10 q -26 -34 -4 -48 q 6 12 14 14 q -6 10 -6 24Z" fill={CRAB} />
      <path d="M44 -10 q 26 -34 4 -48 q -6 12 -14 14 q 6 10 6 24Z" fill={CRAB} />
      <ellipse cx="0" cy="0" rx="48" ry="32" fill={CRAB} />
      <ellipse cx="0" cy="-14" rx="30" ry="9" fill="#fff" opacity="0.12" />
      <circle cx="-17" cy="-8" r="8" fill="#fff" />
      <circle cx="17" cy="-8" r="8" fill="#fff" />
      <circle cx="-17" cy="-7" r="3.6" fill={INK} />
      <circle cx="17" cy="-7" r="3.6" fill={INK} />
      {/* shades */}
      <motion.g
        initial={{ y: 0, rotate: 0 }}
        animate={shadesDrop ? { y: 17, rotate: 9 } : undefined}
        transition={{ delay: cueAt('payoff', 1, 0.2), duration: 0.8, ease: 'easeInOut' }}
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
      >
        <rect x="-32" y="-14" width="27" height="15" rx="6" fill={INK} />
        <rect x="5" y="-14" width="27" height="15" rx="6" fill={INK} />
        <rect x="-6" y="-11" width="12" height="3" fill={INK} />
        <path d="M-28 -11 l 8 0" stroke="#fff" strokeOpacity="0.4" strokeWidth="2" strokeLinecap="round" />
      </motion.g>
      {shadesDrop ? (
        <ellipse cx="0" cy="17" rx="7" ry="6" fill={INK} />
      ) : (
        <path d="M-10 14 Q 0 22 10 14" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      )}
    </g>
  );
}

function Starfish({ x, y, s = 1, rotate = 0, doctor = false }: { x: number; y: number; s?: number; rotate?: number; doctor?: boolean }) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? 9 : 22;
    const a = (Math.PI * 2 * i) / 10 - Math.PI / 2;
    return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
  }).join(' ');
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${s})`}>
      <polygon points={pts} fill={GOLD} strokeLinejoin="round" stroke={GOLD} strokeWidth="5" />
      <circle cx="-5" cy="-3" r="2" fill={INK} />
      <circle cx="5" cy="-3" r="2" fill={INK} />
      <path d="M-4 5 Q 0 8 4 5" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
      {doctor && (
        <g>
          <path d="M-9 -10 Q -12 14 0 15 Q 12 14 9 -10" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
          <circle cx="0" cy="17" r="3.4" fill="#C9D6D8" stroke={INK} strokeWidth="1.4" />
        </g>
      )}
    </g>
  );
}

/* ─── scenes ───────────────────────────────────────────── */

function HookScene() {
  return (
    <>
      <Water id="hook" tone="night">
        <defs>
          <clipPath id="hook-clip">
            <rect x="0" y="0" width="360" height="440" />
          </clipPath>
        </defs>
        <Floor color="#7E8F8A" y={560} />
        <Bubbles seed={2} />
        <Kelp x={40} h={260} delay={0.4} />
        <Kelp x={320} h={300} delay={1.1} />
        {/* Pip peeking out of a teacup shell */}
        <motion.g initial={{ y: 70 }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.3 }}>
          <g clipPath="url(#hook-clip)">
            <Tap say={['Hehe!', 'Hi there!', 'That tickles!']} label="Pip the octopus">
              <g transform="translate(180 392) scale(1.05)">
                <Pip />
              </g>
            </Tap>
          </g>
        </motion.g>
        <g>
          <path d="M92 430 H 268 C 268 520 232 560 180 560 C 128 560 92 520 92 430Z" fill="#F3E6D3" />
          <path d="M92 430 H 268" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
          <path d="M268 450 q 44 0 44 34 q 0 34 -52 34" fill="none" stroke="#F3E6D3" strokeWidth="10" strokeLinecap="round" />
          <path d="M112 470 C 124 520 150 545 180 548" fill="none" stroke="#E2CDB2" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="180" cy="568" rx="108" ry="10" fill="#F3E6D3" opacity="0.5" />
        </g>
        {/* the question */}
        <motion.g
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1, y: [0, -8, 0] }}
          transition={{ scale: { delay: cueAt('hook', 1), type: 'spring', stiffness: 160, damping: 14 }, opacity: { delay: cueAt('hook', 1) }, y: { ...loop(2.4, cueAt('hook', 1) + 0.8) } }}
          style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        >
          <circle cx="278" cy="278" r="34" fill="#fff" opacity="0.92" />
          <path d="M270 266 Q 270 252 280 252 Q 292 252 292 264 Q 292 272 281 277 Q 278 279 278 285" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          <circle cx="278" cy="298" r="3.8" fill={INK} />
          <path d="M252 306 l -12 14" stroke="#fff" strokeOpacity="0.92" strokeWidth="6" strokeLinecap="round" />
        </motion.g>
      </Water>
    </>
  );
}

function SetupScene() {
  return (
    <Water id="setup" tone="day">
      <circle cx="290" cy="90" r="70" fill="#FFE9A8" opacity="0.5" />
      <circle cx="290" cy="90" r="38" fill="#FFF3C9" opacity="0.9" />
      <Floor y={500} />
      <Bubbles count={6} seed={4} />
      <Kelp x={30} h={200} y={520} delay={0.2} />
      <Kelp x={336} h={240} y={520} delay={0.9} color="#3D7F66" />
      {/* clinic sign */}
      <motion.g initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2 }}>
        <rect x="174" y="368" width="8" height="140" rx="3" fill="#C9B58A" />
        <rect x="116" y="338" width="124" height="44" rx="10" fill="#F3E6D3" />
        <rect x="116" y="338" width="124" height="44" rx="10" fill="none" stroke="#D8C7AA" strokeWidth="3" />
        <path d="M138 352 v18 M129 361 h18" stroke={HEART} strokeWidth="5" strokeLinecap="round" />
        <text x="196" y="366" textAnchor="middle" fontSize="12" fontWeight="800" letterSpacing="1.2" fill={INK} fontFamily="Bricolage Grotesque, sans-serif">CHECK-UP</text>
      </motion.g>
      <motion.g initial={{ x: -120, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 60, damping: 16, delay: 0.3 }}>
        <Tap say={['Hello!', 'I’m a bit nervous…', 'Is it a big needle?']} label="Pip">
          <g transform="translate(78 438) scale(0.6)">
            <Pip />
          </g>
        </Tap>
      </motion.g>
      <motion.g initial={{ x: 120, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 60, damping: 16, delay: cueAt('setup', 1, -0.1) }}>
        <Tap say={['Hmph.', 'Nice shades, huh?', 'I was here first!']} label="Rocco the crab">
          <g transform="translate(288 468) scale(0.7)">
            <Rocco />
          </g>
        </Tap>
      </motion.g>
      {/* Dr. Star waves Pip over */}
      <motion.g initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 12, delay: cueAt('setup', 0, 0.3) }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
        <motion.g animate={{ y: [0, -6, 0], rotate: [-3, 3, -3] }} transition={loop(2.4)} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
          <Tap say={['Next patient!', 'Say ahh!', 'Welcome to the clinic!']} label="Dr. Star">
            <Starfish x={196} y={282} s={1.5} doctor />
          </Tap>
        </motion.g>
      </motion.g>
    </Water>
  );
}

function ListenScene() {
  /** One heartbeat ring from the stethoscope. */
  const ring = (delay: number) => (
    <motion.circle
      cx="164"
      cy="372"
      fill="none"
      stroke="#fff"
      strokeWidth="3"
      initial={{ r: 8, opacity: 0 }}
      animate={{ r: [8, 70], opacity: [0.9, 0] }}
      transition={{ delay, duration: 1.4, ease: 'easeOut' }}
    />
  );
  return (
    <Water id="listen" tone="calm">
      <Floor y={540} color="#B9A87F" />
      <Bubbles count={6} seed={7} />
      <Kelp x={26} h={230} delay={0.3} />
      <Kelp x={336} h={200} delay={1} color="#3D7F66" />
      {/* Dr. Star with the stethoscope */}
      <motion.g initial={{ x: -60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 1, ease: 'easeOut' }}>
        <Tap say={['Shhh, listening…', 'Hold still!', 'Interesting…']} label="Dr. Star">
          <Starfish x={78} y={452} s={1.45} rotate={-10} doctor />
        </Tap>
      </motion.g>
      {/* Pip, calm and a little curious */}
      <motion.g animate={{ y: [0, -5, 0] }} transition={loop(3)}>
        <Tap say={['Boop!', 'Am I okay?', 'That’s cold!']} label="Pip">
          <g transform="translate(220 372) scale(1.05)">
            <Pip />
          </g>
        </Tap>
      </motion.g>
      <motion.path
        d="M98 446 Q 100 392 164 372"
        fill="none"
        stroke={INK}
        strokeWidth="3.5"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: 0.7, duration: 1 }}
      />
      <motion.circle cx="164" cy="372" r="7" fill="#C9D6D8" stroke={INK} strokeWidth="2.5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }} />
      {/* beat 1, beat 2, beat 3 */}
      {ring(cueAt('listen', 0, 0.85))}
      {ring(cueAt('listen', 1, 0.2))}
      {ring(cueAt('listen', 1, 0.75))}
      {/* Rocco peeks in */}
      <motion.g initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 70, damping: 14, delay: cueAt('listen', 2) }}>
        <Tap say={['Is that… three?', 'Whoa.']} label="Rocco">
          <g transform="translate(306 480) scale(0.5)">
            <Rocco />
          </g>
        </Tap>
      </motion.g>
    </Water>
  );
}

function RevealScene() {
  /** Leader line from a heart to an underlined label at the screen edge. */
  const label = (x: number, y: number, ex: number, ey: number, text: string, delay: number, side: 'left' | 'right') => {
    const edge = side === 'left' ? 16 : 344;
    return (
      <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay }}>
        <path d={`M${x} ${y} L ${ex} ${ey} H ${edge}`} fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="1.5" strokeLinejoin="round" />
        <text x={edge} y={ey - 6} textAnchor={side === 'left' ? 'start' : 'end'} fontSize="11" fontWeight="700" letterSpacing="0.8" fill="#fff" fontFamily="Bricolage Grotesque, sans-serif">
          {text}
        </text>
      </motion.g>
    );
  };
  return (
    <Water id="reveal" tone="dim" rays={false}>
      <defs>
        <radialGradient id="reveal-spot" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#6FD0D0" stopOpacity="0.5" />
          <stop offset="1" stopColor="#6FD0D0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <motion.circle cx="180" cy="300" r="250" fill="url(#reveal-spot)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }} />
      <Bubbles count={6} seed={8} />
      <motion.g initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.8 }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
        <g transform="translate(180 290) scale(1.3)">
          <Pip xray />
        </g>
      </motion.g>
      {/* the three hearts: two beside the gills, one in the middle */}
      <HeartShape x={138} y={342} size={13} delay={cueAt('reveal', 1, 0.3)} />
      <HeartShape x={222} y={342} size={13} delay={cueAt('reveal', 1, 0.75)} />
      <HeartShape x={180} y={246} size={19} delay={cueAt('reveal', 2, 0.45)} />
      {label(138, 342, 96, 420, 'GILL HEART', cueAt('reveal', 1, 0.3) + 0.3, 'left')}
      {label(222, 342, 264, 420, 'GILL HEART', cueAt('reveal', 1, 0.75) + 0.3, 'right')}
      {label(180, 246, 262, 212, 'BODY HEART', cueAt('reveal', 2, 0.45) + 0.3, 'right')}
    </Water>
  );
}

function PayoffScene() {
  return (
    <Water id="payoff" tone="day">
      <circle cx="70" cy="80" r="60" fill="#FFE9A8" opacity="0.4" />
      <Floor y={510} />
      <Bubbles count={8} seed={3} />
      <Kelp x={330} h={190} y={520} delay={0.4} color="#3D7F66" />
      {/* Rocco, speechless */}
      <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }}>
        <Tap say={['…', 'Wow.', 'Okay, that’s cool.']} label="Rocco">
          <g transform="translate(80 462) scale(0.62)">
            <Rocco shadesDrop />
          </g>
        </Tap>
      </motion.g>
      {/* Dr. Star applauds */}
      <motion.g animate={{ y: [0, -7, 0], rotate: [-4, 4, -4] }} transition={loop(0.9)} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
        <Tap say={['Clean bill of health!', 'Well done, Pip!']} label="Dr. Star">
          <Starfish x={296} y={440} s={1.3} doctor />
        </Tap>
      </motion.g>
      {/* Pip */}
      <motion.g initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 80, damping: 14 }}>
        <motion.g animate={{ y: [0, -8, 0] }} transition={loop(1.6)}>
          <Tap say={['Yay!', 'Three hearts, all good!', 'Hehe!']} label="Pip">
            <g transform="translate(190 392) scale(0.85)">
              <Pip happy />
            </g>
          </Tap>
        </motion.g>
      </motion.g>
      {/* HEALTHY badge */}
      <motion.g
        initial={{ scale: 0, rotate: -20, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 160, damping: 11, delay: cueAt('payoff', 0, 0.2) }}
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
      >
        <path d="M168 262 l -12 40 l 18 -8 l 8 14 l 6 -40Z" fill={HEART} />
        <path d="M192 262 l 12 40 l -18 -8 l -8 14 l -6 -40Z" fill="#D63D5B" />
        <circle cx="180" cy="244" r="34" fill={GOLD} />
        <circle cx="180" cy="244" r="27" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="2.5" />
        <path d="M166 245 l 10 10 l 20 -22" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      </motion.g>
      {/* bubble confetti */}
      {Array.from({ length: 16 }, (_, i) => (
        <motion.circle
          key={i}
          cx={180}
          cy={244}
          r={3 + (i % 4) * 1.5}
          fill={i % 3 === 0 ? GOLD : i % 3 === 1 ? '#fff' : HEART}
          initial={{ opacity: 0, x: 0, y: 0 }}
          animate={{ opacity: [0, 1, 0], x: Math.cos(i * 1.7) * (70 + (i % 5) * 18), y: Math.sin(i * 1.7) * (60 + (i % 4) * 14) }}
          transition={{ delay: cueAt('payoff', 0, 0.2) + 0.1, duration: 1.8 }}
        />
      ))}
    </Water>
  );
}

function RecapScene() {
  return (
    <Water id="recap" tone="calm">
      <Floor y={560} color="#B9A87F" />
      <Bubbles count={6} seed={5} />
      <Kelp x={34} h={240} delay={0.3} />
      <Kelp x={326} h={210} delay={1} color="#3D7F66" />
      <motion.g initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 16 }}>
        <motion.g animate={{ y: [0, -6, 0] }} transition={loop(3)}>
          <Tap say={['Three hearts!', 'Remember me?', 'Hehe!']} label="Pip">
            <g transform="translate(180 400) scale(0.95)">
              <Pip happy />
            </g>
          </Tap>
        </motion.g>
      </motion.g>
      {/* three numbered hearts */}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <HeartShape x={110 + i * 70} y={190} size={17} delay={cueAt('recap', 0, 0.55) + i * 0.4} />
          <motion.text
            x={110 + i * 70}
            y={236}
            textAnchor="middle"
            fontSize="14"
            fontWeight="800"
            fill="#fff"
            fontFamily="Bricolage Grotesque, sans-serif"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: [cueAt('recap', 1, 0.3), cueAt('recap', 1, 0.45), cueAt('recap', 1, 0.85)][i] }}
          >
            {['GILL', 'GILL', 'BODY'][i]}
          </motion.text>
        </g>
      ))}
    </Water>
  );
}

export const SCENE_COMPONENTS: Record<SceneId, () => ReactNode> = {
  hook: HookScene,
  setup: SetupScene,
  listen: ListenScene,
  reveal: RevealScene,
  payoff: PayoffScene,
  recap: RecapScene,
};
