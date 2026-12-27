/** What you see when a helper is used. Drawn over the stove and removed by the game a moment later. */
export type Effect = 'cool_water' | 'low_fire' | 'big_fan' | 'lantern' | 'second_fire' | 'rescue';

const LABEL: Record<Effect, string> = {
  cool_water: '+20s', low_fire: 'Fire turned down', big_fan: 'Air cleared', lantern: 'Lights stay on', second_fire: 'Fire relit · +30s', rescue: '+5s',
};

const many = (n: number) => Array.from({ length: n }, (_, i) => i);
/** A steady spread without Math.random, so a re-render never moves the pieces. */
const scatter = (i: number, step: number, span: number) => (i * step) % span;

export function HelperFx({ effect }: { effect: Effect }) {
  return (
    <div className={`wp-fx is-${effect}`} aria-hidden="true">
      {effect === 'cool_water' && (
        <>
          <svg className="wp-bucket" viewBox="0 0 64 56">
            <path d="M10 14 H54 L48 52 H16 Z" fill="#A7B1B8" stroke="#17241F" strokeWidth="3" strokeLinejoin="round" />
            <ellipse cx="32" cy="14" rx="22" ry="7" fill="#5BB8E8" stroke="#17241F" strokeWidth="3" />
            <path d="M12 16 C14 -4 50 -4 52 16" fill="none" stroke="#17241F" strokeWidth="3" />
          </svg>
          {many(28).map((i) => (
            <span key={i} className="wp-drop" style={{ left: `${24 + scatter(i, 23, 53)}%`, animationDelay: `${0.25 + scatter(i, 7, 14) * 0.06}s` }} />
          ))}
          {many(3).map((i) => <span key={i} className="wp-ripple" style={{ animationDelay: `${0.6 + i * 0.25}s` }} />)}
          {many(6).map((i) => (
            <span key={i} className="wp-puff" style={{ left: `${8 + i * 15}%`, top: `${i % 2 ? 62 : 24}%`, animationDelay: `${0.7 + i * 0.09}s` }} />
          ))}
        </>
      )}
      {effect === 'big_fan' && (
        <>
          <svg className="wp-fan" viewBox="-32 -32 64 64">
            <circle r="30" fill="#FBFAF7" stroke="#17241F" strokeWidth="3" />
            <g className="wp-blades">
              {[0, 120, 240].map((turn) => <path key={turn} d="M0 0 C6 -8 20 -22 6 -26 C-6 -24 -6 -10 0 0Z" fill="#3E6259" transform={`rotate(${turn})`} />)}
            </g>
            <circle r="4" fill="#17241F" />
          </svg>
          {many(9).map((i) => <span key={i} className="wp-wind" style={{ top: `${18 + i * 8}%`, animationDelay: `${scatter(i, 4, 9) * 0.08}s` }} />)}
        </>
      )}
      {(effect === 'low_fire' || effect === 'lantern') && <span className="wp-glow" />}
      {effect === 'second_fire' && (
        <>
          <span className="wp-burst" />
          {many(22).map((i) => (
            <span key={i} className="wp-spark" style={{ left: `${12 + scatter(i, 29, 77)}%`, animationDelay: `${scatter(i, 5, 11) * 0.07}s` }} />
          ))}
        </>
      )}
      <b className="wp-float">{LABEL[effect]}</b>
    </div>
  );
}
