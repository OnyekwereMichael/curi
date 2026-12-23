import './curi-loader.css';

/** Curi's own loading mark: the initials hop while a ring sweeps round them. Takes the text colour around it. */
export function CuriLoader({ size = 40, className = '' }: { size?: number; className?: string }) {
  return (
    <span className={`curi-loader ${className}`} style={{ width: size, height: size, fontSize: size * 0.44 }} aria-hidden="true">
      <svg viewBox="0 0 40 40" fill="none">
        <circle className="curi-loader-track" cx="20" cy="20" r="17.5" />
        <circle className="curi-loader-arc" cx="20" cy="20" r="17.5" pathLength="100" />
      </svg>
      <span className="curi-loader-word">
        <b>C</b>
        <b>u</b>
      </span>
    </span>
  );
}
