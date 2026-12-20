export type ShareThemeKey = 'classic' | 'gold' | 'midnight' | 'harmattan';

export interface ShareTheme {
  key: ShareThemeKey;
  name: string;
  /** Needs the share-card themes pack (gems). */
  premium: boolean;
  bg: string;
  ink: string;
  muted: string;
  rule: string;
  ember: string;
  moss: string;
  /** Border of the card itself. */
  edge: string;
  /** Small colour dot shown in the picker. */
  swatch: string;
}

export const SHARE_THEMES: Record<ShareThemeKey, ShareTheme> = {
  classic: {
    key: 'classic', name: 'Classic', premium: false,
    bg: '#F6F4EF', ink: '#1C2B3A', muted: '#6B7882', rule: 'rgba(28, 43, 58, 0.12)', ember: '#C73B20', moss: '#3E6259',
    edge: 'rgba(28, 43, 58, 0.12)', swatch: '#F6F4EF',
  },
  gold: {
    key: 'gold', name: 'Gold', premium: true,
    bg: 'linear-gradient(160deg, #FFF4C9 0%, #F6D977 55%, #E3B53C 100%)', ink: '#3A2A05', muted: '#765A17', rule: 'rgba(58, 42, 5, 0.2)', ember: '#8A4300', moss: '#5E5210',
    edge: 'rgba(138, 100, 10, 0.5)', swatch: '#E8BE4A',
  },
  midnight: {
    key: 'midnight', name: 'Midnight', premium: true,
    bg: 'linear-gradient(160deg, #0B1330 0%, #17235E 60%, #263A94 100%)', ink: '#F2F4FF', muted: '#AEB8E6', rule: 'rgba(242, 244, 255, 0.2)', ember: '#FFC857', moss: '#8FE3C0',
    edge: 'rgba(169, 184, 255, 0.35)', swatch: '#17235E',
  },
  harmattan: {
    key: 'harmattan', name: 'Harmattan', premium: true,
    bg: 'linear-gradient(160deg, #F8E7CD 0%, #E3AE72 55%, #BF6F3E 100%)', ink: '#3B1F0F', muted: '#6C4527', rule: 'rgba(59, 31, 15, 0.22)', ember: '#7A2B0E', moss: '#4A4A1E',
    edge: 'rgba(122, 43, 14, 0.35)', swatch: '#D49358',
  },
};

export const SHARE_THEME_ORDER: ShareThemeKey[] = ['classic', 'gold', 'midnight', 'harmattan'];

const STORAGE_KEY = 'curi_share_theme';

export function loadShareTheme(): ShareThemeKey {
  try {
    const v = localStorage.getItem(STORAGE_KEY) as ShareThemeKey | null;
    if (v && v in SHARE_THEMES) return v;
  } catch {
    /* storage unavailable */
  }
  return 'classic';
}

export function saveShareTheme(k: ShareThemeKey) {
  try {
    localStorage.setItem(STORAGE_KEY, k);
  } catch {
    /* storage unavailable */
  }
}
