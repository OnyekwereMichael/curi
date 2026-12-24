// Draws the milestone image and shares it. It matches the celebration screen:
// the same colours and the same drawing of Curi.
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { StreakArt } from '../components/streak/StreakArt';
import { getStreakTier, type StreakTier } from './streakTiers';

const FONT = '"Bricolage Grotesque", sans-serif';

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350; // 4:5, works for feeds, WhatsApp and stories

/** Renders the drawing off screen and turns it into an image the canvas can use. */
async function loadArt(tier: StreakTier): Promise<HTMLImageElement> {
  const host = document.createElement('div');
  const root = createRoot(host);
  flushSync(() => root.render(createElement(StreakArt, { tier })));
  const svg = host.querySelector('svg')!;
  svg.setAttribute('width', '640');
  svg.setAttribute('height', '680');
  const xml = new XMLSerializer().serializeToString(svg);
  root.unmount();

  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  await img.decode();
  return img;
}

function drawCard(ctx: CanvasRenderingContext2D, days: number, name: string, tier: StreakTier, art: HTMLImageElement) {
  const W = CARD_WIDTH;
  const H = CARD_HEIGHT;

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, tier.bg[0]);
  bg.addColorStop(0.55, tier.bg[1]);
  bg.addColorStop(1, tier.bg[2]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = '#fff';
  ctx.font = `800 76px ${FONT}`;
  ctx.fillText('curi', W / 2, 130);

  ctx.drawImage(art, (W - 560) / 2, 160, 560, 595);

  const cream = ctx.createLinearGradient(0, 780, 0, 1040);
  cream.addColorStop(0, '#FFF9DC');
  cream.addColorStop(1, '#FFE58F');
  ctx.fillStyle = cream;
  ctx.font = `800 340px ${FONT}`;
  ctx.fillText(String(days), W / 2, 1035);

  ctx.fillStyle = '#fff';
  ctx.font = `800 84px ${FONT}`;
  ctx.fillText('day streak', W / 2, 1125);

  const date = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  ctx.globalAlpha = 0.8;
  ctx.font = `700 40px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(name || tier.title, 80, 1235, 560);
  ctx.textAlign = 'right';
  ctx.fillText(date, W - 80, 1235);
  ctx.textAlign = 'center';
  ctx.fillText('trycuri.app', W / 2, 1310);
  ctx.globalAlpha = 1;
}

// Don't draw before the brand fonts are ready, but never hang waiting for them.
async function waitForFonts() {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.race([
      document.fonts.load('800 100px Bricolage Grotesque'),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);
  } catch {
    // fall back to the system fonts
  }
}

export async function createMilestoneImage(days: number, name = ''): Promise<File | null> {
  try {
    await waitForFonts();
    const tier = getStreakTier(days);
    const art = await loadArt(tier);
    const canvas = document.createElement('canvas');
    canvas.width = CARD_WIDTH;
    canvas.height = CARD_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    drawCard(ctx, days, name, tier, art);

    const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) return null;
    return new File([blob], `curi-${days}-day-streak.png`, { type: 'image/png' });
  } catch {
    return null;
  }
}

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

// Tries the best option the device offers: the image through the share sheet,
// then plain text through the share sheet, then copying the text.
export async function shareMilestone(days: number, image: File | null): Promise<ShareResult> {
  const url = `https://www.trycuri.app/?utm_source=share&utm_medium=milestone&utm_campaign=streak_${days}`;
  const text = `${days}-day streak on Curi. One word and one fact a day, and it adds up.`;

  try {
    if (image && navigator.canShare && navigator.canShare({ files: [image] })) {
      // some apps drop a separate url when a file is attached, so it goes in the text
      await navigator.share({ files: [image], text: `${text} ${url}` });
      return 'shared';
    }
    if (navigator.share) {
      await navigator.share({ title: 'Curi', text, url });
      return 'shared';
    }
  } catch (err: any) {
    if (err?.name === 'AbortError') return 'cancelled'; // they closed the share sheet
    // anything else: fall through and copy instead
  }

  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    return 'copied';
  } catch {
    return 'failed';
  }
}