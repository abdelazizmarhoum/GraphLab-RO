/**
 * store/authStore.js
 * État d'authentification global (Zustand).
 *
 * Le token est stocké dans expo-secure-store (chiffré) ET dans SQLite
 * (table session) pour permettre la lecture hors ligne sans SecureStore.
 */

import { create } from 'zustand';

const useAuthStore = create((set) => ({
  /** Utilisateur connecté ou null */
  user: null,

  /** JWT courant ou null */
  token: null,

  /** true si un utilisateur est connecté (token présent et non expiré) */
  isAuthenticated: false,

  /** true pendant le chargement initial de la session depuis SQLite */
  isLoading: true,

  // ── Actions ───────────────────────────────────────────────────────────────

  /**
   * Appelé après inscription ou connexion réussie.
   * @param {{ id, email, name }} user
   * @param {string} token
   */
  login(user, token) {
    set({ user, token, isAuthenticated: true, isLoading: false });
  },

  /** Appelé à la déconnexion ou à l'expiration du token. */
  logout() {
    set({ user: null, token: null, isAuthenticated: false, isLoading: false });
  },

  /** Appelé quand la session locale a été lue au démarrage (qu'il y ait un token ou non). */
  setLoaded() {
    set({ isLoading: false });
  },

  /** Met à jour les informations de l'utilisateur (sans toucher au token). */
  updateUser(user) {
    set({ user });
  },
}));

export default useAuthStore;
