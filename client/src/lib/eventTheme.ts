import type { SystemSettings } from './api';

export type ThemePresetKey =
  | 'tech'
  | 'running'
  | 'gala'
  | 'eco'
  | 'pastel'
  | 'ocean'
  | 'sakura'
  | 'midnight'
  | 'corporate'
  | 'health'
  | 'sunset'
  | 'royal'
  | 'cyberpunk'
  | 'coffee'
  | 'monochrome'
  | 'custom';
export type HomeCardStyle =
  | 'holo'
  | 'cube3d'
  | 'prism3d'
  | 'metallic3d'
  | 'radar3d'
  | 'glass'
  | 'bib'
  | 'poster'
  | 'neon'
  | 'minimal'
  | 'badge'
  | 'split'
  | 'floating'
  | 'ticketStub';
export type HomeBgPattern = 'aurora' | 'grid' | 'waves' | 'dots' | 'mesh' | 'spotlight' | 'stripes' | 'hexagon' | 'bokeh' | 'photo';
export type FooterStyle = 'glass' | 'gradient' | 'minimal' | 'bordered' | 'card' | 'dark' | 'compact' | 'image';
export type RegistrationLayout = 'classic' | 'split' | 'cover' | 'wizard';

export const THEME_PRESETS: Record<Exclude<ThemePresetKey, 'custom'>, {
  c1: string;
  c2: string;
  c3: string;
  toneCount: '2' | '3';
}> = {
  tech: { c1: '#6366f1', c2: '#8b5cf6', c3: '#06b6d4', toneCount: '3' },
  running: { c1: '#f97316', c2: '#ef4444', c3: '#eab308', toneCount: '3' },
  gala: { c1: '#d97706', c2: '#f59e0b', c3: '#78350f', toneCount: '2' },
  eco: { c1: '#10b981', c2: '#06b6d4', c3: '#3b82f6', toneCount: '3' },
  pastel: { c1: '#ec4899', c2: '#a855f7', c3: '#38bdf8', toneCount: '3' },
  ocean: { c1: '#0284c7', c2: '#0ea5e9', c3: '#2dd4bf', toneCount: '3' },
  sakura: { c1: '#f43f5e', c2: '#fb7185', c3: '#fda4af', toneCount: '2' },
  midnight: { c1: '#7c3aed', c2: '#db2777', c3: '#f59e0b', toneCount: '3' },
  corporate: { c1: '#1d4ed8', c2: '#0f766e', c3: '#38bdf8', toneCount: '2' },
  health: { c1: '#0d9488', c2: '#38bdf8', c3: '#34d399', toneCount: '3' },
  sunset: { c1: '#f97316', c2: '#ec4899', c3: '#8b5cf6', toneCount: '3' },
  royal: { c1: '#1e3a8a', c2: '#eab308', c3: '#3b82f6', toneCount: '2' },
  cyberpunk: { c1: '#06b6d4', c2: '#d946ef', c3: '#fde047', toneCount: '3' },
  coffee: { c1: '#92400e', c2: '#d97706', c3: '#fbbf24', toneCount: '3' },
  monochrome: { c1: '#334155', c2: '#64748b', c3: '#94a3b8', toneCount: '2' },
};

const HEX_RE = /^#[0-9a-f]{6}$/i;
const safeHex = (val: string | undefined, fallback: string) => (val && HEX_RE.test(val.trim()) ? val.trim() : fallback);

export function getThemePalette(settings: Partial<SystemSettings>) {
  const c1 = safeHex(settings.theme_color_1, '#6366f1');
  const c2 = safeHex(settings.theme_color_2, '#8b5cf6');
  const c3 = safeHex(settings.theme_color_3, '#06b6d4');
  const toneCount = settings.theme_tone_count === '2' ? 2 : 3;
  const ctaGradient = toneCount === 3
    ? `linear-gradient(135deg, ${c1}, ${c2}, ${c3})`
    : `linear-gradient(135deg, ${c1}, ${c2})`;
  const softGradient = toneCount === 3
    ? `radial-gradient(circle at 18% 22%, ${c1}33, transparent 52%), radial-gradient(circle at 82% 28%, ${c2}30, transparent 54%), radial-gradient(circle at 55% 84%, ${c3}2b, transparent 56%)`
    : `radial-gradient(circle at 20% 25%, ${c1}36, transparent 55%), radial-gradient(circle at 80% 75%, ${c2}30, transparent 55%)`;

  return { c1, c2, c3, toneCount, ctaGradient, softGradient };
}
