import type { AppRoute } from '../types/brief';

/**
 * Shared workspace theme tokens.
 *
 * Each protected workspace page gets its own colour identity through CSS
 * custom properties set by DashboardShell. Pages consume them via
 * `var(--ws-*)` so all six pages share one visual system while looking
 * distinct from one another.
 */

export interface WorkspaceTheme {
  /** Page background (colour or gradient). */
  bg: string;
  /** Primary card / panel surface. */
  surface: string;
  /** Secondary surface (inset panels, hover states). */
  surfaceAlt: string;
  /** Primary text colour. */
  ink: string;
  /** Secondary / muted text colour. */
  muted: string;
  /** Hairline border colour. */
  border: string;
  /** Primary accent colour. */
  accent: string;
  /** Secondary accent colour. */
  accent2: string;
  /** Gradient for primary buttons and strong headers. */
  gradient: string;
  /** Soft tinted background for badges / highlights. */
  tint: string;
}

const BASE = {
  ink: '#18211F',
  muted: 'rgba(24, 33, 31, 0.62)',
};

export const WORKSPACE_THEMES: Partial<Record<AppRoute, WorkspaceTheme>> = {
  dashboard: {
    ...BASE,
    bg: 'linear-gradient(165deg, #F7EEDF 0%, #F3E7F2 55%, #EFE4F6 100%)',
    surface: 'rgba(255, 253, 250, 0.92)',
    surfaceAlt: '#F5EDE2',
    border: 'rgba(69, 33, 63, 0.14)',
    accent: '#45213F',
    accent2: '#F06435',
    gradient: 'linear-gradient(135deg, #45213F 0%, #6B3560 55%, #F06435 130%)',
    tint: 'rgba(185, 167, 245, 0.22)',
  },
  'new-analysis': {
    ...BASE,
    bg: 'linear-gradient(165deg, #F2F4EC 0%, #EAF4F1 55%, #E9F0F8 100%)',
    surface: 'rgba(255, 255, 253, 0.94)',
    surfaceAlt: '#EDF3EA',
    border: 'rgba(52, 73, 200, 0.14)',
    accent: '#3449C8',
    accent2: '#31C5B0',
    gradient: 'linear-gradient(135deg, #3449C8 0%, #3E63D8 55%, #31C5B0 130%)',
    tint: 'rgba(200, 232, 106, 0.28)',
  },
  projects: {
    ...BASE,
    bg: 'linear-gradient(165deg, #F1EDFB 0%, #EAE3FA 55%, #E4F0F4 100%)',
    surface: 'rgba(255, 255, 253, 0.94)',
    surfaceAlt: '#EDE8F8',
    border: 'rgba(104, 71, 201, 0.15)',
    accent: '#6847C9',
    accent2: '#268C86',
    gradient: 'linear-gradient(135deg, #6847C9 0%, #7B5BD6 55%, #268C86 140%)',
    tint: 'rgba(234, 227, 250, 0.7)',
  },
  history: {
    ...BASE,
    bg: 'linear-gradient(165deg, #E9E7F7 0%, #E4E9F8 55%, #EAF0F7 100%)',
    surface: 'rgba(255, 255, 253, 0.94)',
    surfaceAlt: '#E7E5F4',
    border: 'rgba(41, 51, 110, 0.15)',
    accent: '#29336E',
    accent2: '#F07870',
    gradient: 'linear-gradient(135deg, #29336E 0%, #3A4A8F 55%, #B9A7F5 150%)',
    tint: 'rgba(131, 201, 234, 0.25)',
  },
  settings: {
    ...BASE,
    bg: 'linear-gradient(165deg, #F7EEDD 0%, #F2E9D8 55%, #EDEBDD 100%)',
    surface: 'rgba(255, 252, 246, 0.95)',
    surfaceAlt: '#F3ECDD',
    border: 'rgba(200, 107, 72, 0.18)',
    accent: '#C86B48',
    accent2: '#7D9651',
    gradient: 'linear-gradient(135deg, #C86B48 0%, #D98A5F 55%, #7D9651 140%)',
    tint: 'rgba(175, 161, 215, 0.28)',
  },
  support: {
    ...BASE,
    bg: 'linear-gradient(165deg, #EDF6F2 0%, #F4F3E4 55%, #F8F5ED 100%)',
    surface: 'rgba(255, 255, 252, 0.95)',
    surfaceAlt: '#E7F2EC',
    border: 'rgba(23, 107, 101, 0.15)',
    accent: '#176B65',
    accent2: '#E5B94F',
    gradient: 'linear-gradient(135deg, #176B65 0%, #1E8578 55%, #E5B94F 140%)',
    tint: 'rgba(216, 239, 229, 0.6)',
  },
  results: {
    ...BASE,
    bg: 'linear-gradient(165deg, #E2F2EA 0%, #E4F4F0 55%, #F4ECDD 100%)',
    surface: 'rgba(255, 255, 253, 0.95)',
    surfaceAlt: '#E7F2EA',
    border: 'rgba(18, 60, 53, 0.15)',
    accent: '#123C35',
    accent2: '#55D6BE',
    gradient: 'linear-gradient(135deg, #123C35 0%, #1E6E5C 55%, #F28C45 145%)',
    tint: 'rgba(85, 214, 190, 0.22)',
  },
  questions: {
    ...BASE,
    bg: 'linear-gradient(165deg, #F8E9EF 0%, #F6ECF0 55%, #F3EBDD 100%)',
    surface: 'rgba(255, 253, 251, 0.95)',
    surfaceAlt: '#F9EDF1',
    border: 'rgba(99, 43, 69, 0.16)',
    accent: '#632B45',
    accent2: '#E78BA5',
    gradient: 'linear-gradient(135deg, #632B45 0%, #8A3E5C 55%, #E78BA5 150%)',
    tint: 'rgba(243, 216, 167, 0.4)',
  },
  collaboration: {
    ...BASE,
    bg: 'linear-gradient(165deg, #EDF4EE 0%, #F4EFE4 55%, #F6EFE8 100%)',
    surface: 'rgba(255, 253, 249, 0.95)',
    surfaceAlt: '#EDF3EA',
    border: 'rgba(40, 102, 83, 0.16)',
    accent: '#286653',
    accent2: '#C86B48',
    gradient: 'linear-gradient(135deg, #286653 0%, #1E7A55 55%, #C86B48 145%)',
    tint: 'rgba(200, 232, 106, 0.22)',
  },
  brief: {
    ...BASE,
    bg: 'linear-gradient(165deg, #F5F0E6 0%, #F0EBE0 55%, #EDF3EC 100%)',
    surface: 'rgba(255, 255, 253, 0.96)',
    surfaceAlt: '#F1EDE2',
    border: 'rgba(36, 74, 135, 0.16)',
    accent: '#244A87',
    accent2: '#C77C46',
    gradient: 'linear-gradient(135deg, #244A87 0%, #2E5BA8 55%, #9BD7B5 150%)',
    tint: 'rgba(155, 215, 181, 0.3)',
  },
};

export const FALLBACK_THEME: WorkspaceTheme = WORKSPACE_THEMES.dashboard!;

export function getWorkspaceTheme(route: AppRoute): WorkspaceTheme {
  return WORKSPACE_THEMES[route] ?? FALLBACK_THEME;
}

/** Convert a theme into React CSS custom properties for inline styles. */
export function themeToCssVars(theme: WorkspaceTheme): Record<string, string> {
  return {
    '--ws-bg': theme.bg,
    '--ws-surface': theme.surface,
    '--ws-surface-alt': theme.surfaceAlt,
    '--ws-ink': theme.ink,
    '--ws-muted': theme.muted,
    '--ws-border': theme.border,
    '--ws-accent': theme.accent,
    '--ws-accent-2': theme.accent2,
    '--ws-gradient': theme.gradient,
    '--ws-tint': theme.tint,
  };
}
