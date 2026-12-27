/**
 * db/settingsRepository.js
 * Lecture / écriture des paramètres applicatifs locaux (table app_settings).
 */

export async function getSetting(db, key, defaultValue = '') {
  const row = await db.getFirstAsync(
    'SELECT value FROM app_settings WHERE key = ?',
    [key]
  );
  return row ? row.value : defaultValue;
}

export async function setSetting(db, key, value) {
  await db.runAsync(
    'INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)',
    [key, value]
  );
}

export async function getThemeMode(db) {
  const val = await getSetting(db, 'theme', 'system');
  if (val === 'light' || val === 'dark' || val === 'system') return val;
  return 'system';
}

export async function setThemeMode(db, mode) {
  return setSetting(db, 'theme', mode);
}

export async function getGeminiApiKey(db) {
  return getSetting(db, 'gemini_api_key', '');
}

export async function setGeminiApiKey(db, apiKey) {
  return setSetting(db, 'gemini_api_key', String(apiKey ?? '').trim());
}

export async function clearGeminiApiKey(db) {
  await db.runAsync("DELETE FROM app_settings WHERE key = 'gemini_api_key'");
}
