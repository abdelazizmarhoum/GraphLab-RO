/**
 * __tests__/authService.test.js
 * Tests unitaires du service d'authentification et du sessionRepository.
 */

import {
  saveSession,
  loadSession,
  clearSession,
  isSessionValid,
} from '../db/sessionRepository';

// ── Mock expo-secure-store (déjà dans __mocks__) ──────────────────────────────
// Auto-résolu par Jest via moduleNameMapper dans package.json

// ── Mock de la DB SQLite ──────────────────────────────────────────────────────
function makeMockDb() {
  const store = {};
  return {
    // runAsync stocke la session en mémoire
    runAsync: jest.fn(async (sql, params) => {
      if (sql.includes('INSERT OR REPLACE INTO session')) {
        store.session = {
          user_id:    params[0],
          email:      params[1],
          name:       params[2],
          token:      params[3],
          expires_at: params[4],
        };
      }
      if (sql.includes('DELETE FROM session')) {
        delete store.session;
      }
    }),
    getFirstAsync: jest.fn(async (sql) => {
      if (sql.includes('FROM session')) return store.session ?? null;
      return null;
    }),
    _store: store,
  };
}

// ── isSessionValid ────────────────────────────────────────────────────────────

describe('isSessionValid', () => {
  test('retourne true si la date est dans le futur', () => {
    const future = new Date(Date.now() + 3600 * 1000).toISOString();
    expect(isSessionValid(future)).toBe(true);
  });

  test('retourne false si la date est passée', () => {
    const past = new Date(Date.now() - 1000).toISOString();
    expect(isSessionValid(past)).toBe(false);
  });

  test('retourne false sur une valeur vide', () => {
    expect(isSessionValid('')).toBe(false);
    expect(isSessionValid(null)).toBe(false);
    expect(isSessionValid(undefined)).toBe(false);
  });
});

// ── saveSession / loadSession / clearSession ──────────────────────────────────

describe('sessionRepository', () => {
  const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();

  const sessionData = {
    userId:    'user-123',
    email:     'test@example.com',
    name:      'Test User',
    token:     'fake.jwt.token',
    expiresAt,
  };

  test('saveSession appelle runAsync avec les bons paramètres', async () => {
    const db = makeMockDb();
    await saveSession(db, sessionData);

    expect(db.runAsync).toHaveBeenCalledWith(
      expect.stringContaining('INSERT OR REPLACE INTO session'),
      ['user-123', 'test@example.com', 'Test User', 'fake.jwt.token', expiresAt]
    );
  });

  test('loadSession retourne la session sauvegardée', async () => {
    const db = makeMockDb();
    await saveSession(db, sessionData);
    const loaded = await loadSession(db);

    expect(loaded).toEqual({
      userId:    'user-123',
      email:     'test@example.com',
      name:      'Test User',
      token:     'fake.jwt.token',
      expiresAt,
    });
  });

  test('loadSession retourne null si aucune session', async () => {
    const db = makeMockDb();
    const loaded = await loadSession(db);
    expect(loaded).toBeNull();
  });

  test('clearSession supprime la session', async () => {
    const db = makeMockDb();
    await saveSession(db, sessionData);
    await clearSession(db);
    const loaded = await loadSession(db);
    expect(loaded).toBeNull();
  });
});
