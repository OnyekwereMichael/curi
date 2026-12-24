import { useId } from 'react';
import { Otter } from '../Otter';
import type { StreakTier } from '../../lib/streakTiers';

// Everything here uses plain SVG attributes (no CSS classes), because the same
// drawing is copied into the shareable image.

const INK = '#2A1B14';

/** Curi in a tier's outfit, standing in front of a big flame. */
export function StreakArt({ tier }: { tier: StreakTier }) {
  const glow = useId();
  const [outer, inner] = tier.flame;
  const wears = (o: StreakTier['outfit'][number]) => tier.outfit.includes(o);

  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 340" width="100%" height="100%" aria-hidden="true">
      <defs>
        <radialGradient id={glow} cx="50%" cy="56%" r="50%">
          <stop offset="0%" stopColor="#fff" />
          <stop offset="45%" stopColor={inner} />
          <stop offset="100%" stopColor={outer} />
        </radialGradient>
      </defs>

      <ellipse cx="160" cy="304" rx="112" ry="24" fill={outer} opacity="0.45" />
      <path
        fill={`url(#${glow})`}
        d="M160 312 C86 312 36 262 36 196 C36 132 82 96 128 76 C160 62 186 44 204 14 C218 34 220 50 214 64 C236 58 254 44 262 30 C276 62 268 84 254 96 C266 96 278 92 286 84 C292 112 278 132 264 142 C278 158 284 176 284 196 C284 262 234 312 160 312 Z"
      />

      <g transform="translate(60 96)">
        {wears('cape') && (
          <path d="M62 128 Q100 112 138 128 L182 204 Q150 190 128 212 L72 212 Q50 190 18 204 Z" fill="#D62D4A" stroke="#8E1730" strokeWidth="3" strokeLinejoin="round" />
        )}
        <Otter mood="excited" size={200} />

        {wears('band') && (
          <g>
            <path d="M45 66 Q100 32 155 66" fill="none" stroke="#fff" strokeWidth="13" strokeLinecap="round" />
            <path d="M47 66 Q100 33 153 66" fill="none" stroke="#2F7BF0" strokeWidth="4" strokeLinecap="round" />
          </g>
        )}
        {wears('shades') && (
          <g>
            <path d="M46 82 L70 86 M154 82 L130 86" stroke={INK} strokeWidth="6" strokeLinecap="round" />
            <path d="M68 82 H99 L95 98 Q92 105 82 105 Q72 104 70 96 Z" fill={INK} />
            <path d="M101 82 H132 L130 96 Q128 104 118 105 Q108 105 105 98 Z" fill={INK} />
            <path d="M96 85 Q100 82 104 85" fill="none" stroke={INK} strokeWidth="4" />
            <path d="M77 86 L85 86 L79 99 L74 96 Z M110 86 L118 86 L112 99 L107 96 Z" fill="#fff" opacity="0.8" />
          </g>
        )}
        {wears('party') && (
          <g>
            <path d="M100 -20 L130 36 Q100 46 70 36 Z" fill="#FF4F7B" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
            <path d="M87 6 L117 20 M77 24 L103 38" stroke="#FFE14D" strokeWidth="6" />
            <circle cx="100" cy="-22" r="9" fill="#FFE14D" />
          </g>
        )}
        {wears('cap') && (
          <g>
            <path d="M72 28 V48 Q100 60 128 48 V28 Z" fill="#1F2A44" />
            <path d="M100 0 L162 24 L100 46 L38 24 Z" fill="#2B3A5E" stroke="#1F2A44" strokeWidth="3" strokeLinejoin="round" />
            <path d="M100 24 L148 32 V58" fill="none" stroke="#FFD21F" strokeWidth="4" strokeLinecap="round" />
            <circle cx="148" cy="62" r="7" fill="#FFD21F" />
          </g>
        )}
        {wears('crown') && (
          <g>
            <path d="M62 40 L56 -4 L80 18 L100 -14 L120 18 L144 -4 L138 40 Q100 28 62 40 Z" fill="#FFD21F" stroke="#B57B00" strokeWidth="4" strokeLinejoin="round" />
            <circle cx="100" cy="17" r="6" fill="#E8472A" />
            <circle cx="77" cy="28" r="3.5" fill="#2F7BF0" />
            <circle cx="123" cy="28" r="3.5" fill="#2F7BF0" />
          </g>
        )}
      </g>

      {[[52, 92, 13], [284, 190, 10], [40, 248, 7]].map(([x, y, r]) => (
        <path
          key={x}
          fill="#fff"
          d={`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`}
        />
      ))}
    </svg>
  );
}
