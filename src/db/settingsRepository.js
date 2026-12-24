/**
 * db/settingsRepository.js
 * Lecture / écriture des paramètres applicatifs (table app_settings).
 */

/**
 * Lit une valeur de paramètre.
 * @param {object} db
 * @param {string} key
 * @param {string} [defaultValue]
 * @returns {Promise<string>}
 */
export async function getSetting(db, key, defaultValue = '') {
  const row = await db.getFirstAsync(
    'SELECT value FROM app_settings WHERE key = ?', [key]
  );
  return row ? row.value : defaultValue;
}

/**
 * Écrit ou met à jour une valeur de paramètre.
 * @param {object} db
 * @param {string} key
 * @param {string} value
 */
export async function setSetting(db, key, value) {
  await db.runAsync(
    'INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)',
    [key, value]
  );
}

/**
 * Raccourci : retourne l'URL du serveur.
 * @param {object} db
 * @returns {Promise<string>}
 */
export async function getServerUrl(db) {
  return getSetting(db, 'server_url', 'http://localhost:3000/api');
}

/**
 * Raccourci : met à jour l'URL du serveur.
 * @param {object} db
 * @param {string} url
 */
export async function setServerUrl(db, url) {
  return setSetting(db, 'server_url', url);
}

/**
 * Raccourci : retourne le mode de thème ('system' | 'light' | 'dark').
 * @param {object} db
 * @returns {Promise<'system'|'light'|'dark'>}
 */
export async function getThemeMode(db) {
  const val = await getSetting(db, 'theme', 'system');
  if (val === 'light' || val === 'dark' || val === 'system') return val;
  return 'system';
}

/**
 * Raccourci : enregistre le mode de thème.
 * @param {object} db
 * @param {'system'|'light'|'dark'} mode
 */
export async function setThemeMode(db, mode) {
  return setSetting(db, 'theme', mode);
}
