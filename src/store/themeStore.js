/**
 * store/themeStore.js
 * Theme preference state: 'system' | 'light' | 'dark'.
 */

import { create } from 'zustand';

const VALID_MODES = new Set(['system', 'light', 'dark']);

const useThemeStore = create((set) => ({
  mode: 'system',

  setMode(mode) {
    if (!VALID_MODES.has(mode)) return;
    set({ mode });
  },
}));

export default useThemeStore;
