import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { X, Lock } from 'lucide-react';
import { CuriLoader } from './ui/CuriLoader';
import { cn } from '../lib/utils';
import type { ShareData } from './useShareCard';
import { useShareCard } from './useShareCard';
import CuriLogo from '../../public/apple-touch-icon.png';
import { useAuth } from '../contexts/AuthContext';
import { hasShareThemes } from '../services/gems';
import { championName, championTier } from './BadgeMedal';
import { SHARE_THEMES, SHARE_THEME_ORDER, loadShareTheme, saveShareTheme, type ShareTheme, type ShareThemeKey } from '../lib/shareThemes';

interface ShareCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: ShareData | null;
}

const SITE_URL = 'trycuri.app';

/** The card is always designed and exported at this width. The preview scales to fit the screen. */
const CARD_WIDTH = 440;

/** The card reads every colour from the active theme (Classic unless a bought theme is chosen). */
const ThemeCtx = createContext<ShareTheme>(SHARE_THEMES.classic);

/* -------------------------------------------------------------------------- */
/*  Card                                                                      */
/* -------------------------------------------------------------------------- */

function CardShell({
  accent,
  label,
  tagline = 'One word, one fact, every day',
  children,
}: {
  accent: string;
  label: string;
  tagline?: string;
  children: React.ReactNode;
}) {
  const T = useContext(ThemeCtx);
  const today = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div
      style={{
        width: CARD_WIDTH,
        minHeight: 540,
        boxSizing: 'border-box',
        padding: '36px 40px 32px',
        display: 'flex',
        flexDirection: 'column',
        background: T.bg,
        borderRadius: 16,
        border: `1px solid ${T.edge}`,
        fontFamily: "'Bricolage Grotesque', sans-serif",
        color: T.ink,
      }}
    >
      {/* Brand row — NO flexbox here. html2canvas cannot reliably resolve flex
           cross-axis alignment for mixed children. Instead the logo + wordmark are
           pure inline-block siblings (html2canvas-safe vertical centering), and the
           date is absolutely positioned so it never touches inline flow. */}
     <div
  style={{
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 32,
    marginBottom: 44,
  }}
>
  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
    <img
      src={CuriLogo}
      alt=""
      width={32}
      height={32}
      style={{ borderRadius: 8, display: 'block', flexShrink: 0 }}
    />
    {/* <span
      style={{
        fontFamily: "'Bricolage Grotesque', sans-serif",
        fontWeight: 600,
        fontSize: 20,
        lineHeight: 1,
        letterSpacing: '-0.02em',
        display: 'block',
        transform: 'translateY(-1px)',
      }}
    >
      Curi
    </span> */}
  </div>

  <span
    style={{
      fontSize: 12,
      lineHeight: 1,
      color: T.muted,
      display: 'block',
    }}
  >
    {today}
  </span>
</div>

      {/* Label */}
      <div
        style={{
          fontSize: 13,
          fontWeight: 600,
          lineHeight: '18px',
          color: accent,
          marginBottom: 12,
        }}
      >
        {label}
      </div>

      {/* Content */}
      <div style={{ flex: 1 }}>{children}</div>

      {/* Footer */}
      <div
        style={{
          marginTop: 36,
          paddingTop: 18,
          borderTop: `1px solid ${T.rule}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          lineHeight: '18px',
          fontSize: 12,
        }}
      >
        <span style={{ fontWeight: 600, color: accent }}>{SITE_URL}</span>
        <span style={{ color: T.muted }}>{tagline}</span>
      </div>
    </div>
  );
}

function wordSize(word: string) {
  if (word.length > 14) return 38;
  if (word.length > 11) return 46;
  if (word.length > 8) return 54;
  return 64;
}

const MEDAL: Record<string, [string, string, string]> = {
  gold: ['#FFE98A', '#E0A412', '#5E4100'],
  silver: ['#F7F9FB', '#AAB5BF', '#33414B'],
  bronze: ['#F2BE8F', '#C4803F', '#4A2A0E'],
  top10: ['#C2E5DB', '#4E9484', '#0F3B33'],
};
const ordinalOf = (n: number) => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);

function ShareCardContent({ data }: { data: ShareData }) {
  const T = useContext(ThemeCtx);
  if (data.type === 'champion') {
    const tier = championTier(data.rank);
    const [light, mid, ink] = MEDAL[tier];
    return (
      <CardShell accent={T.ember} label="Weekly champion" tagline="Top 10 every week">
        <div style={{ textAlign: 'center', paddingTop: 8 }}>
          <div
            style={{
              width: 132,
              height: 132,
              borderRadius: '50%',
              margin: '0 auto 24px',
              background: `linear-gradient(145deg, ${light}, ${mid})`,
              border: `6px solid ${light}`,
              boxShadow: '0 6px 18px rgba(0,0,0,0.18)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: ink,
              fontFamily: "'Bricolage Grotesque', sans-serif",
              fontWeight: 800,
              fontSize: 44,
              letterSpacing: '-0.02em',
            }}
          >
            {ordinalOf(data.rank)}
          </div>
          <h2 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontSize: 34, fontWeight: 700, lineHeight: 1.15, letterSpacing: '-0.02em', margin: '0 0 8px' }}>
            {championName(tier)}
          </h2>
          <div style={{ fontSize: 15, color: T.muted, marginBottom: 28 }}>Week {data.weekNo}</div>
          <div style={{ fontSize: 24, fontWeight: 700, marginBottom: 6 }}>{data.name}</div>
          <div style={{ fontSize: 14, color: T.muted, maxWidth: 300, margin: '0 auto 28px', lineHeight: 1.5 }}>
            finished {ordinalOf(data.rank)} on Curi's weekly leaderboard
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 28, fontSize: 14 }}>
            <div>
              <div style={{ fontSize: 26, fontWeight: 700, color: T.ember, lineHeight: 1.1 }}>{data.xp}</div>
              <div style={{ color: T.muted, marginTop: 4 }}>XP this week</div>
            </div>
            <div>
              <div style={{ fontSize: 26, fontWeight: 700, color: T.moss, lineHeight: 1.1 }}>+{data.gems}</div>
              <div style={{ color: T.muted, marginTop: 4 }}>gems earned</div>
            </div>
          </div>
        </div>
      </CardShell>
    );
  }
  if (data.type === 'dailyChallenge') {
    const squares = Array.from({ length: data.total }, (_, i) => i < data.score);
    return (
      <CardShell accent={T.ember} label="Daily challenge">
        <h2
          style={{
            fontFamily: "'Bricolage Grotesque', sans-serif",
            fontSize: 28,
            fontWeight: 700,
            lineHeight: 1.2,
            letterSpacing: '-0.02em',
            margin: '0 0 20px',
          }}
        >
          Curi #{data.challengeNumber} · {data.score}/{data.total}
        </h2>
        <div style={{ display: 'flex', gap: 8, marginBottom: 28 }}>
          {squares.map((hit, i) => (
            <div
              key={i}
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: hit ? T.moss : 'transparent',
                border: hit ? 'none' : `1.5px solid ${T.rule}`,
              }}
            />
          ))}
        </div>
        <div style={{ fontSize: 14, color: T.ember, fontWeight: 600 }}>🔥 {data.streak} day streak</div>
        <p style={{ fontSize: 13, color: T.muted, marginTop: 20, maxWidth: 320 }}>
          No spoilers. Copies as text too.
        </p>
      </CardShell>
    );
  }

  if (data.type === 'word') {
    return (
      <CardShell accent={T.ember} label="Word of the day">
        <h2
          style={{
            fontFamily: "'Bricolage Grotesque', sans-serif",
            fontSize: wordSize(data.word),
            fontWeight: 700,
            lineHeight: 1.15,
            letterSpacing: '-0.025em',
            margin: 0,
            paddingBottom: 6,
            overflowWrap: 'anywhere',
          }}
        >
          {data.word}
        </h2>

        <p
          style={{
            fontSize: 18,
            lineHeight: 1.55,
            margin: 0,
            paddingTop: 16,
            maxWidth: 340,
          }}
        >
          {data.definition}
        </p>

        <div style={{ marginTop: 40 }}>
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              lineHeight: '16px',
              color: T.muted,
              marginBottom: 10,
            }}
          >
            Example
          </div>
          <p
            style={{
              fontFamily: "'Bricolage Grotesque', sans-serif",
              fontSize: 16,
              lineHeight: 1.6,
              // fontStyle: 'italic',
              margin: 0,
              paddingLeft: 16,
              borderLeft: `2px solid ${T.ember}`,
              color: T.ink,
              opacity: 0.8,
            }}
          >
            “{data.exampleSentence}”
          </p>
        </div>
      </CardShell>
    );
  }

  return (
    <CardShell accent={T.moss} label="Fact of the day">
      <h2
        style={{
          fontFamily: "'Bricolage Grotesque', sans-serif",
          fontSize: 32,
          fontWeight: 700,
          lineHeight: 1.2,
          letterSpacing: '-0.02em',
          margin: '0 0 16px',
        }}
      >
        {data.hookLine}
      </h2>

      <p
        style={{
          fontSize: 15,
          lineHeight: 1.65,
          color: T.muted,
          margin: '0 0 28px',
        }}
      >
        {data.contextLine}
      </p>

      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {data.bullets.map((bullet, idx) => (
          <li
            key={idx}
            style={{
              fontSize: 14,
              lineHeight: 1.6,
              padding: '12px 0',
              borderTop: `1px solid ${T.rule}`,
            }}
          >
            {bullet}
          </li>
        ))}
      </ul>
    </CardShell>
  );
}

/* -------------------------------------------------------------------------- */
/*  Modal                                                                     */
/* -------------------------------------------------------------------------- */

export function ShareCardModal({ isOpen, onClose, data }: ShareCardModalProps) {
  // Off-screen, full-size copy used only for image export. Output is identical on every device.
  const exportRef = useRef<HTMLDivElement>(null);
  // Visible preview, scaled to fit the available width.
  const previewBoxRef = useRef<HTMLDivElement>(null);
  const previewCardRef = useRef<HTMLDivElement>(null);

  const { isGenerating, generateImage, downloadImage, nativeShare, canNativeShare } =
    useShareCard();
  const [imageReady, setImageReady] = useState(false);
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [scale, setScale] = useState(1);
  const [cardHeight, setCardHeight] = useState(540);
  const { user } = useAuth();
  const navigate = useNavigate();
  const [owned, setOwned] = useState(false);
  const [chosen, setChosen] = useState<ShareThemeKey>(loadShareTheme);
  const [lockedHint, setLockedHint] = useState(false);
  // A theme you haven't bought never applies, whatever was saved on this device.
  const theme = SHARE_THEMES[owned || !SHARE_THEMES[chosen].premium ? chosen : 'classic'];

  // Find out whether the signed-in user owns the themes pack.
  useEffect(() => {
    if (!isOpen || !user) {
      setOwned(false);
      return;
    }
    let live = true;
    hasShareThemes().then((v) => live && setOwned(v)).catch(() => live && setOwned(false));
    return () => {
      live = false;
    };
  }, [isOpen, user]);

  const pickTheme = (k: ShareThemeKey) => {
    if (SHARE_THEMES[k].premium && !owned) {
      setLockedHint(true);
      return;
    }
    setLockedHint(false);
    setChosen(k);
    saveShareTheme(k);
  };

  // Fit the preview to the container
  useLayoutEffect(() => {
    if (!isOpen || !data) return;
    const box = previewBoxRef.current;
    const card = previewCardRef.current;
    if (!box || !card) return;

    const measure = () => {
      setScale(Math.min(1, box.clientWidth / CARD_WIDTH));
      setCardHeight(card.offsetHeight);
    };
    measure();

    const ro = new ResizeObserver(measure);
    ro.observe(box);
    ro.observe(card);
    return () => ro.disconnect();
  }, [isOpen, data]);

  // Generate the image once fonts are ready
  useEffect(() => {
    setImageReady(false);
    setGeneratedUrl(null);
    if (!isOpen || !data) {
      setDownloadSuccess(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        await document.fonts?.ready;
      } catch {
        /* ignore */
      }
      await new Promise((r) => setTimeout(r, 150));
      if (cancelled || !exportRef.current) return;
      const url = await generateImage(exportRef.current);
      if (!cancelled && url) {
        setGeneratedUrl(url);
        setImageReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, data, generateImage, theme.key]);

  // Escape to close, lock background scroll
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  const handleDownload = useCallback(() => {
    if (!generatedUrl || !data) return;
    const filename =
      data.type === 'word'
        ? `curi-word-${data.word.toLowerCase().replace(/\s+/g, '-')}.png`
        : data.type === 'dailyChallenge'
        ? `curi-challenge-${data.challengeNumber}.png`
        : data.type === 'champion'
        ? `curi-champion-week-${data.weekNo}.png`
        : `curi-fact-${Date.now()}.png`;
    downloadImage(generatedUrl, filename);
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 2000);
  }, [generatedUrl, data, downloadImage]);

  const handleShare = useCallback(async () => {
    if (!generatedUrl || !data) return;
    const title = data.type === 'word' ? `Word: ${data.word}` : data.type === 'dailyChallenge' ? 'Daily Challenge' : data.type === 'champion' ? 'Weekly Champion' : 'Fact of the Day';
    const shared = await nativeShare(generatedUrl, title);
    if (!shared) handleDownload();
  }, [generatedUrl, data, nativeShare, handleDownload]);

  if (!isOpen || !data) return null;

  const busy = isGenerating || !imageReady;

  // Portaled to <body>: WordCard/FactCard can be rendered inside a rotated
  // ancestor (the homepage's tilted preview cards), and a transformed
  // ancestor turns `position: fixed` into something relative to IT instead
  // of the viewport — which tilted this entire dialog, its close button and
  // the off-screen export copy html2canvas reads from. Escaping to <body>
  // via a portal keeps this fixed regardless of where it's opened from.
  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Share card"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="absolute inset-0 bg-ink-900/50 pointer-events-none"
        style={{ animation: 'shareFade 0.2s ease-out' }}
      />

      {/* Sheet on mobile, dialog on larger screens */}
      <div
        className="relative bg-paper w-full sm:max-w-[520px] flex flex-col overflow-hidden rounded-t-sheet sm:rounded-sheet shadow-raised"
        style={{
          maxHeight: 'calc(100dvh - env(safe-area-inset-top, 0px) - 8px)',
          animation: 'shareRise 0.25s ease-out',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between pl-5 pr-3 h-14 shrink-0">
          <h3 className="font-display text-base font-bold text-ink-900">Share</h3>
          <button
            onClick={onClose}
            className="h-10 w-10 -mr-1 inline-flex items-center justify-center rounded-full text-ink-500 hover:text-ink-900 hover:bg-ink-900/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900/30"
            aria-label="Close"
            type="button"
          >
            <X size={18} />
          </button>
        </div>

        {/* Preview */}
        <div className="flex-1 min-h-0 overflow-y-auto bg-ink-900/[0.04] px-4 py-5 sm:px-6 sm:py-6">
          <div ref={previewBoxRef} className="mx-auto w-full" style={{ maxWidth: CARD_WIDTH }}>
            <div
              style={{
                width: CARD_WIDTH * scale,
                height: cardHeight * scale,
                marginInline: 'auto',
                borderRadius: 16 * scale,
                boxShadow: '0 1px 2px rgba(28,43,58,0.08), 0 8px 24px rgba(28,43,58,0.08)',
              }}
            >
              <div
                ref={previewCardRef}
                style={{
                  width: CARD_WIDTH,
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                }}
              >
                <ThemeCtx.Provider value={theme}>
                  <ShareCardContent data={data} />
                </ThemeCtx.Provider>
              </div>
            </div>
          </div>
        </div>

        {/* Theme picker: only for signed-in users, since themes are a gem reward */}
        {user && (
          <div className="shrink-0 border-t border-line px-4 sm:px-6 pt-3 pb-2">
            <div className="flex items-center gap-2 overflow-x-auto" role="radiogroup" aria-label="Card theme">
              {SHARE_THEME_ORDER.map((k) => {
                const t = SHARE_THEMES[k];
                const locked = t.premium && !owned;
                const on = theme.key === k;
                return (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => pickTheme(k)}
                    className={cn(
                      'shrink-0 inline-flex items-center gap-1.5 h-9 pl-2 pr-3 rounded-full border text-xs font-semibold transition-colors',
                      on ? 'border-ink-900 bg-ink-900/5 text-ink-900' : 'border-line text-ink-500 hover:text-ink-900'
                    )}
                  >
                    <span className="h-5 w-5 rounded-full border border-ink-900/20" style={{ background: t.swatch }} />
                    {t.name}
                    {locked && <Lock size={11} aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
            {lockedHint && !owned && (
              <p className="mt-2 text-xs text-ink-500">
                Gold, Midnight and Harmattan unlock for 4 gems.{' '}
                <button type="button" onClick={() => { onClose(); navigate('/store'); }} className="font-bold text-ember-600 underline underline-offset-2">
                  Open the Gem Store
                </button>
              </p>
            )}
          </div>
        )}

        {/* Actions */}
        <div
          className="flex items-center gap-3 px-4 sm:px-6 pt-4 shrink-0 border-t border-line"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))' }}
        >
          {busy ? (
            <div
              className="flex items-center justify-center gap-2 w-full h-11 text-sm text-ink-500"
              role="status"
            >
              <CuriLoader size={24} className="-my-1" />
              <span>Preparing image</span>
            </div>
          ) : (
            <>
              <button
                onClick={handleDownload}
                className={cn(
                  'flex-1 h-11 rounded-control text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900/30',
                  downloadSuccess
                    ? 'bg-moss-50 text-moss-600'
                    : canNativeShare
                      ? 'bg-ink-900/5 text-ink-900 hover:bg-ink-900/10'
                      : 'bg-ember-600 text-on-ember hover:brightness-105'
                )}
                type="button"
              >
                {downloadSuccess ? 'Saved' : 'Download'}
              </button>

              {canNativeShare && (
                <button
                  onClick={handleShare}
                  className="flex-1 h-11 rounded-control bg-ember-600 text-on-ember text-sm font-semibold hover:brightness-105 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember-500/50 focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
                  type="button"
                >
                  Share
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Full-size export copy, kept off-screen so the saved image never depends on screen size */}
      <div
        aria-hidden="true"
        style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none' }}
      >
        <div ref={exportRef} style={{ width: CARD_WIDTH }}>
          <ThemeCtx.Provider value={theme}>
            <ShareCardContent data={data} />
          </ThemeCtx.Provider>
        </div>
      </div>

      <style>{`
        @keyframes shareFade {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes shareRise {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          [role="dialog"] * { animation: none !important; }
        }
      `}</style>
    </div>,
    document.body
  );
}