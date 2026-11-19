/**
 * App.js
 * Point d'entrée React Native de GraphLab RO.
 *
 * Responsabilités :
 *   1. Fournir SQLiteProvider (expo-sqlite) à toute l'arborescence.
 *   2. Restaurer la session locale au démarrage (sans réseau).
 *   3. Configurer l'URL du serveur et l'intercepteur 401 sur Axios.
 *   4. Monter AppNavigator (Auth ou MainTabs selon authStore).
 */

import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';

import AppNavigator from './src/navigation/AppNavigator';
import { runMigrations } from './src/db/migrations';
import { restoreSession } from './src/utils/authService';
import { setBaseURL, setUnauthorizedHandler } from './src/utils/api';
import { getServerUrl } from './src/db/settingsRepository';
import useAuthStore from './src/store/authStore';

// ── Composant interne : accès au contexte SQLite ──────────────────────────────
function AppBootstrap() {
  const db         = useSQLiteContext();
  const authLogin  = useAuthStore((s) => s.login);
  const authLogout = useAuthStore((s) => s.logout);
  const setLoaded  = useAuthStore((s) => s.setLoaded);

  useEffect(() => {
    async function bootstrap() {
      try {
        // 1. Lire l'URL du serveur et l'injecter dans Axios
        const url = await getServerUrl(db);
        setBaseURL(url);

        // 2. Gestionnaire 401 global
        setUnauthorizedHandler(async () => {
          const { clearSession } = await import('./src/db/sessionRepository');
          await clearSession(db);
          authLogout();
        });

        // 3. Restaurer la session depuis SQLite (hors-ligne)
        const session = await restoreSession(db);
        if (session) {
          authLogin(
            { id: session.userId, email: session.email, name: session.name },
            session.token
          );
        } else {
          setLoaded();
        }
      } catch (err) {
        console.warn('[bootstrap] Erreur :', err.message);
        setLoaded();
      }
    }

    bootstrap();
  }, [authLogin, authLogout, db, setLoaded]);

  return <AppNavigator />;
}

// ── Composant racine ──────────────────────────────────────────────────────────
export default function App() {
  return (
    <SQLiteProvider
      databaseName="graphlab.db"
      onInit={async (db) => {
        await runMigrations(db);
      }}
      useSuspense={false}
    >
      <StatusBar style="dark" />
      <AppBootstrap />
    </SQLiteProvider>
  );
}
