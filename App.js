/**
 * App.js
 * Point d'entrée React Native de GraphLab RO (100% local).
 *
 * Responsabilités :
 *   1. Fournir SQLiteProvider (expo-sqlite) et exécuter les migrations locales.
 *   2. Restaurer le thème (system/light/dark) depuis SQLite.
 *   3. Monter AppNavigator directement sur les écrans principaux.
 */

import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';

import AppNavigator from './src/navigation/AppNavigator';
import { runMigrations } from './src/db/migrations';
import { getThemeMode } from './src/db/settingsRepository';
import useThemeStore from './src/store/themeStore';
import useTheme from './src/theme/useTheme';

function AppBootstrap() {
  const db           = useSQLiteContext();
  const setThemeMode = useThemeStore((s) => s.setMode);
  const { isDark }   = useTheme();

  useEffect(() => {
    getThemeMode(db)
      .then((savedTheme) => setThemeMode(savedTheme))
      .catch((err) => console.warn('[bootstrap] Erreur thème :', err.message));
  }, [db, setThemeMode]);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <AppNavigator />
    </>
  );
}

export default function App() {
  return (
    <SQLiteProvider
      databaseName="graphlab.db"
      onInit={async (db) => {
        await runMigrations(db);
      }}
      useSuspense={false}
    >
      <AppBootstrap />
    </SQLiteProvider>
  );
}
