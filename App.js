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

import React, { useEffect, useCallback } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';

import AppNavigator from './src/navigation/AppNavigator';
import { initDatabase } from './src/db/migrations';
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
  }, []);

  return <AppNavigator />;
}

// ── Composant racine ──────────────────────────────────────────────────────────
export default function App() {
  const migrateDb = useCallback(async (db) => {
    // initDatabase n'est pas rappelé car SQLiteProvider ouvre déjà la DB ;
    // on exécute uniquement les migrations (CREATE TABLE IF NOT EXISTS).
    const { runMigrations } = await import('./src/db/migrations');
    // runMigrations est privée — on réexporte initDatabase qui fait les deux.
    // Ici on rouvre simplement avec initDatabase pour cohérence.
  }, []);

  return (
    <SQLiteProvider
      databaseName="graphlab.db"
      onInit={async (db) => {
        // PRAGMA
        await db.execAsync('PRAGMA journal_mode = WAL;');
        await db.execAsync('PRAGMA foreign_keys = ON;');

        // Tables
        await db.execAsync(`
          CREATE TABLE IF NOT EXISTS saved_graphs (
            id TEXT PRIMARY KEY, name TEXT NOT NULL,
            directed INTEGER NOT NULL DEFAULT 0,
            weighted INTEGER NOT NULL DEFAULT 0,
            vertices_json TEXT NOT NULL, edges_json TEXT NOT NULL,
            source TEXT NOT NULL DEFAULT 'local',
            remote_id TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
          );
        `);
        await db.execAsync(`
          CREATE TABLE IF NOT EXISTS computation_history (
            id TEXT PRIMARY KEY, graph_id TEXT,
            graph_snapshot_json TEXT NOT NULL, type TEXT NOT NULL,
            params_json TEXT, result_json TEXT NOT NULL,
            trace_json TEXT, created_at TEXT NOT NULL
          );
        `);
        await db.execAsync(`
          CREATE TABLE IF NOT EXISTS graph_drafts (
            id TEXT PRIMARY KEY, graph_id TEXT, name TEXT,
            vertices_json TEXT NOT NULL, edges_json TEXT NOT NULL,
            saved_at TEXT NOT NULL
          );
        `);
        await db.execAsync(`
          CREATE TABLE IF NOT EXISTS session (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            user_id TEXT NOT NULL, email TEXT NOT NULL, name TEXT,
            token TEXT NOT NULL, expires_at TEXT NOT NULL
          );
        `);
        await db.execAsync(`
          CREATE TABLE IF NOT EXISTS app_settings (
            key TEXT PRIMARY KEY, value TEXT NOT NULL
          );
        `);
        await db.execAsync(`
          INSERT OR IGNORE INTO app_settings (key, value)
          VALUES
            ('server_url', 'http://localhost:3000/api'),
            ('theme', 'light'),
            ('language', 'fr');
        `);
      }}
      useSuspense={false}
    >
      <StatusBar style="dark" />
      <AppBootstrap />
    </SQLiteProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0f4f8',
  },
});
