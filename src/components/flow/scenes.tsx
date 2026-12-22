import { motion } from 'framer-motion';

/** An envelope that lands, opens its flap and lifts the letter out. */
export function Envelope({
  body = '#C96F53',
  front = '#D9846A',
  flap = '#A94A30',
  size = 170,
}: {
  body?: string;
  front?: string;
  flap?: string;
  size?: number;
}) {
  const fromTop = { originX: 0.5, originY: 0 };
  const fromBottom = { originX: 0.5, originY: 1 };

  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      aria-hidden="true"
      style={{ display: 'block', margin: '0 auto', overflow: 'visible' }}
      initial={{ opacity: 0, scale: 0.3, rotate: -14, y: 40 }}
      animate={{ opacity: 1, scale: 1, rotate: 0, y: 0 }}
      transition={{ type: 'spring', stiffness: 210, damping: 17, delay: 0.1 }}
    >
      {/* back of the envelope */}
      <rect x="20" y="84" width="160" height="100" rx="10" fill={body} />

      {/* opened flap, behind the letter */}
      <motion.path
        d="M22 88 L100 18 L178 88 Z"
        fill={flap}
        strokeLinejoin="round"
        style={fromBottom}
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ delay: 0.72, duration: 0.2, ease: 'easeOut' }}
      />

      {/* letter */}
      <motion.g
        initial={{ y: 0 }}
        animate={{ y: -34 }}
        transition={{ delay: 0.92, type: 'spring', stiffness: 170, damping: 15 }}
      >
        <rect x="42" y="92" width="116" height="84" rx="8" fill="#FFFCF5" />
        {[110, 126, 142].map((y, i) => (
          <motion.path
            key={y}
            d={`M58 ${y} H${i === 0 ? 104 : 142}`}
            stroke={i === 0 ? '#17241F' : '#C9C6BA'}
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ delay: 1.15 + i * 0.12, duration: 0.3 }}
          />
        ))}
      </motion.g>

      {/* front pocket */}
      <path d="M20 88 L100 144 L180 88 V174 Q180 184 170 184 H30 Q20 184 20 174 Z" fill={front} />

      {/* closed flap, folds away */}
      <motion.path
        d="M22 86 H178 L100 146 Z"
        fill={flap}
        style={fromTop}
        initial={{ scaleY: 1 }}
        animate={{ scaleY: 0 }}
        transition={{ delay: 0.52, duration: 0.2, ease: 'easeIn' }}
      />
    </motion.svg>
  );
}

/** Big tick that bursts in: disc, ripple, then the stroke. */
export function SuccessCheck({ size = 112, color = '#B5C4A5', ink = '#17241F' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      aria-hidden="true"
      style={{ display: 'block', margin: '0 auto', overflow: 'visible' }}
    >
      <motion.circle
        cx="60"
        cy="60"
        r="52"
        fill="none"
        stroke={color}
        strokeWidth="6"
        initial={{ scale: 0.8, opacity: 0.9 }}
        animate={{ scale: 1.55, opacity: 0 }}
        transition={{ delay: 0.3, duration: 0.7, ease: 'easeOut' }}
      />
      <motion.circle
        cx="60"
        cy="60"
        r="52"
        fill={color}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 15 }}
      />
      <motion.path
        d="M36 62 L53 78 L85 44"
        fill="none"
        stroke={ink}
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: 0.28, duration: 0.4, ease: 'easeOut' }}
      />
    </svg>
  );
}
