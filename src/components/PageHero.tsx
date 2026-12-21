import { Otter, type OtterMood } from './Otter';
import './page-skin.css';

interface PageHeroProps {
  /** Small mono caption above the title. */
  caption: string;
  /** Title text before the accent word. */
  title: string;
  /** The orange, underlined word. */
  accent: string;
  /** Text after the accent word (usually "."). */
  after?: string;
  sub?: string;
  /** Otter speech bubble. Leave out for no mascot. */
  bubble?: string;
  mood?: OtterMood;
}

/** The shared page header from the new design: otter + bubble, mono caption, big title with a curly underlined word. Use inside `.page-skin`. */
export function PageHero({ caption, title, accent, after = '.', sub, bubble, mood = 'excited' }: PageHeroProps) {
  return (
    <div className="ps-hero">
      <span className="ps-shape ring" aria-hidden="true" />
      <span className="ps-shape sun" aria-hidden="true" />
      <svg className="ps-shape star" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 0 C12.8 7.5 16.5 11.2 24 12 C16.5 12.8 12.8 16.5 12 24 C11.2 16.5 7.5 12.8 0 12 C7.5 11.2 11.2 7.5 12 0Z" fill="currentColor" />
      </svg>
      {bubble && (
        <div className="ps-greet">
          <Otter mood={mood} size={64} />
          <p className="ps-bubble">{bubble}</p>
        </div>
      )}
      <div>
        <p className="ps-mono mb-2">{caption}</p>
        <h1 className="ps-h1">
          {title}{' '}
          <span className="ps-accent">
            {accent}
            <svg className="ps-underline" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true">
              <path d="M3 9 Q 19 1 35 8 T 67 8 T 99 8 T 131 8 T 163 8 T 197 7" fill="none" stroke="#F2D24F" strokeWidth="5" strokeLinecap="round" />
            </svg>
          </span>
          {after}
        </h1>
        {sub && <p className="ps-sub mt-3">{sub}</p>}
      </div>
    </div>
  );
}
