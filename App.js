/**
 * App.js
 * Point d'entrée React Native de GraphLab RO (100% local).
 *
 * Responsabilités :
 *   1. Fournir SQLiteProvider (expo-sqlite) et exécuter les migrations locales.
 *   2. Restaurer le thème (system/light/dark) depuis SQLite dès l'initialisation.
 *   3. Monter AppNavigator directement sur les écrans principaux.
 */

import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider } from 'expo-sqlite';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AppNavigator from './src/navigation/AppNavigator';
import { runMigrations } from './src/db/migrations';
import { getThemeMode } from './src/db/settingsRepository';
import useThemeStore from './src/store/themeStore';
import useTheme from './src/theme/useTheme';

function AppShell() {
  const { isDark } = useTheme();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <AppNavigator />
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SQLiteProvider
        databaseName="graphlab.db"
        onInit={async (db) => {
          await runMigrations(db);
          const savedTheme = await getThemeMode(db);
          useThemeStore.getState().setMode(savedTheme);
        }}
        useSuspense={false}
      >
        <AppShell />
      </SQLiteProvider>
    </SafeAreaProvider>
  );
}
