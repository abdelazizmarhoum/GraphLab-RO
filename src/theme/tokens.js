/**
 * theme/tokens.js
 * Modern Precision Lab design tokens — Light & Dark palettes,
 * Indigo & Cyan accent system, typography, spacing, and elevation.
 */

import { Platform } from 'react-native';

export const LIGHT_COLORS = {
  // Surfaces
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceSubtle: '#F1F5F9',
  surfaceMuted: '#E2E8F0',
  surfaceElevated: '#FFFFFF',

  // Borders
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',

  // Typography
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',

  // Brand Accents (Indigo + Cyan)
  primary: '#4F46E5',
  primaryHover: '#4338CA',
  primarySoft: '#EEF2FF',
  primaryBorder: '#C7D2FE',
  primaryText: '#FFFFFF',

  accent: '#0891B2',
  accentSoft: '#ECFEFF',
  accentBorder: '#A5F3FC',

  // Semantic
  success: '#059669',
  successSoft: '#ECFDF5',
  successBorder: '#A7F3D0',

  warning: '#D97706',
  warningSoft: '#FFFBEB',
  warningBorder: '#FDE68A',

  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  dangerBorder: '#FECACA',

  // Whiteboard Canvas
  canvasBg: '#F8FAFC',
  canvasDot: '#CBD5E1',

  // Overlay
  backdrop: 'rgba(15, 23, 42, 0.45)',
  tabBarBg: '#FFFFFF',
};

export const DARK_COLORS = {
  // Surfaces
  bg: '#0B1120',
  surface: '#111827',
  surfaceSubtle: '#1E293B',
  surfaceMuted: '#334155',
  surfaceElevated: '#1E293B',

  // Borders
  border: '#1F2937',
  borderStrong: '#334155',

  // Typography
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#64748B',

  // Brand Accents (Indigo + Cyan)
  primary: '#6366F1',
  primaryHover: '#818CF8',
  primarySoft: '#1E1B4B',
  primaryBorder: '#3730A3',
  primaryText: '#FFFFFF',

  accent: '#22D3EE',
  accentSoft: '#083344',
  accentBorder: '#155E75',

  // Semantic
  success: '#10B981',
  successSoft: '#064E3B',
  successBorder: '#065F46',

  warning: '#F59E0B',
  warningSoft: '#451A03',
  warningBorder: '#92400E',

  danger: '#F87171',
  dangerSoft: '#450A0A',
  dangerBorder: '#991B1B',

  // Whiteboard Canvas
  canvasBg: '#0F172A',
  canvasDot: '#334155',

  // Overlay
  backdrop: 'rgba(2, 6, 23, 0.72)',
  tabBarBg: '#0F172A',
};

/** Curated 8-color graph coloring palette (high contrast in light & dark) */
export const GRAPH_COLOR_PALETTE = [
  '#6366F1', // Indigo
  '#06B6D4', // Cyan
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#EC4899', // Pink
  '#8B5CF6', // Violet
  '#EF4444', // Red
  '#14B8A6', // Teal
];

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
};

export const RADIUS = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
};

export const MONO_FONT = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

export const TYPOGRAPHY = {
  display: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  h1: { fontSize: 22, fontWeight: '700', letterSpacing: -0.3 },
  h2: { fontSize: 17, fontWeight: '700', letterSpacing: -0.2 },
  h3: { fontSize: 15, fontWeight: '700' },
  body: { fontSize: 14, fontWeight: '400', lineHeight: 20 },
  bodyMedium: { fontSize: 14, fontWeight: '600', lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '500', lineHeight: 16 },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  mono: { fontFamily: MONO_FONT, fontSize: 12 },
};

export function createShadows(isDark) {
  return {
    sm: isDark
      ? {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.35,
          shadowRadius: 3,
          elevation: 2,
        }
      : {
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.05,
          shadowRadius: 3,
          elevation: 1,
        },
    md: isDark
      ? {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.45,
          shadowRadius: 10,
          elevation: 4,
        }
      : {
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.08,
          shadowRadius: 12,
          elevation: 3,
        },
  };
}
