/**
 * theme/useTheme.js
 * Resolves the active theme (light/dark) from system preference + user override.
 */

import { useMemo } from 'react';
import { useColorScheme } from 'react-native';
import useThemeStore from '../store/themeStore';
import {
  DARK_COLORS,
  LIGHT_COLORS,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  createShadows,
} from './tokens';

export default function useTheme() {
  const systemScheme = useColorScheme();
  const mode = useThemeStore((state) => state.mode);
  const setMode = useThemeStore((state) => state.setMode);

  const isDark = mode === 'dark' || (mode === 'system' && systemScheme === 'dark');

  return useMemo(() => ({
    isDark,
    mode,
    setMode,
    colors: isDark ? DARK_COLORS : LIGHT_COLORS,
    spacing: SPACING,
    radius: RADIUS,
    typography: TYPOGRAPHY,
    shadows: createShadows(isDark),
  }), [isDark, mode, setMode]);
}
