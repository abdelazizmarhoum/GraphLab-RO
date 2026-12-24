# GraphLab RO — Migration Plan to a 100% Local Personal App

> **Status:** Planning & Analysis Only (no code modified yet)  
> **Goal:** Remove the Express/PostgreSQL backend, external REST API, authentication (login/register), and public sharing/collection so GraphLab RO becomes a clean, 100% local, personal offline-first mobile app backed solely by SQLite.

---

## 1. Architectural Shift (Before vs. After)

### Before (Multi-User + Client/Server)
```text
Mobile App (Expo)
  ├── AuthStack (Login / Register → JWT)
  ├── MainTabs: Graphes | Collection | Historique | Paramètres
  ├── SQLite (saved_graphs, computation_history, graph_drafts, session, app_settings)
  ├── SecureStore (JWT)
  └── Axios ──► Express Backend (backend/) ──► PostgreSQL (users, graphs)
```

### After (Personal Local-Only App)
```text
Mobile App (Expo — 100% Local)
  ├── MainTabs: Graphes | [Historique*] | Paramètres
  │     └── GraphesStack: MesGraphes → Éditeur → Analyse | PlusCourtChemin | Coloration
  └── SQLite (saved_graphs, graph_drafts, app_settings[, computation_history*])
```
*\*See Section 5 for the design choice on keeping or removing `computation_history`.*

---

## 2. Files & Folders to DELETE Completely

| Path | Reason for Removal |
|---|---|
| `backend/` *(entire directory)* | Express server, PostgreSQL schema/migrations, JWT middleware, auth & graphs routes are no longer needed |
| `src/screens/AuthScreen.js` | No login or registration flow |
| `src/screens/CollectionScreen.js` | No shared public graph gallery |
| `src/store/authStore.js` | No user session or authentication state |
| `src/utils/authService.js` | No register/login/logout/session restore logic |
| `src/utils/api.js` | No Axios HTTP client or REST API calls |
| `src/db/sessionRepository.js` | No JWT/session persistence in SQLite or SecureStore |
| `src/__mocks__/expo-secure-store.js` | Mock for removed `expo-secure-store` dependency |
| `src/__tests__/authService.test.js` | Tests for removed authentication service |

---

## 3. Files to MODIFY (Detailed Breakdown)

### A. App Bootstrap & Navigation
1. **`App.js`**
   - Remove `restoreSession`, `setBaseURL`, `setUnauthorizedHandler`, `getServerUrl`, and `useAuthStore`.
   - Keep `SQLiteProvider` + `runMigrations(db)` and theme restoration (`getThemeMode(db)` → `useThemeStore`).
   - Mount `AppNavigator` directly without waiting for auth state.

2. **`src/navigation/AppNavigator.js`**
   - Remove `AuthStack`, `AuthNavigator`, `AuthScreen`, `CollectionScreen`, `LoadingScreen` auth checks, and `useAuthStore`.
   - Launch directly into `MainTabNavigator`.
   - Remove the **Collection** tab from `MainTabNavigator`.
   - Resulting bottom tabs:
     - **Graphes** (`MesGraphes` → `Éditeur` → `Analyse` | `PlusCourtChemin` | `Coloration`)
     - **Historique** *(if kept — see Section 5)*
     - **Paramètres**

### B. Database Layer (`src/db/`)
3. **`src/db/migrations.js`**
   - **Remove** the `session` table creation.
   - **Simplify `saved_graphs`:** Remove `source`, `remote_id`, and `publication_status` columns (all graphs are local personal graphs).
     ```sql
     CREATE TABLE IF NOT EXISTS saved_graphs (
       id            TEXT PRIMARY KEY,
       name          TEXT NOT NULL,
       directed      INTEGER NOT NULL DEFAULT 0,
       weighted      INTEGER NOT NULL DEFAULT 0,
       vertices_json TEXT NOT NULL,
       edges_json    TEXT NOT NULL,
       created_at    TEXT NOT NULL,
       updated_at    TEXT NOT NULL
     );
     ```
   - **Simplify `app_settings`:** Remove the default `('server_url', 'http://localhost:3000/api')` row; keep `('theme', 'system')` and `('language', 'fr')`.
   - **Update `computation_history`** *(if kept)*: Remove `user_id` column and `idx_computation_history_user_created` index (no multi-account isolation needed).
   - **Keep `graph_drafts`** so editor auto-save continues to protect unsaved work.
   - *Note for existing dev devices:* Clean migrations or drop obsolete `session` table cleanly with `DROP TABLE IF EXISTS session;`.

4. **`src/db/graphRepository.js`**
   - Remove `source`, `remoteId`, `publicationStatus` fields from `rowToGraph()` and `createGraph()`.
   - Remove `markGraphPublishing`, `markGraphPublished`, and `markGraphPublicationFailed`.
   - Keep pure local CRUD: `getAllGraphs`, `getGraphById`, `createGraph`, `updateGraph`, `deleteGraph`, `saveDraft`, `loadDraft`, `clearDraft`.

5. **`src/db/settingsRepository.js`**
   - Remove `getServerUrl` and `setServerUrl`.
   - Keep `getSetting`, `setSetting`, `getThemeMode`, `setThemeMode`.

6. **`src/db/historyRepository.js`** *(if History is kept)*
   - Remove the `userId` requirement/error check in `saveHistory()` and remove `WHERE user_id = ?` filtering in `getHistory(db, limit = 50)`.

### C. Screens (`src/screens/`)
7. **`src/screens/MyGraphsScreen.js`**
   - Remove `graphsAPI`, `validateGraph` (publication check), `markGraphPublishing`, `markGraphPublished`, `markGraphPublicationFailed`, `publishingId` state, and `handlePublish()`.
   - Remove the **Publier** button and publication status badges (`Publié` / `Échec pub.`) from each graph card.
   - Keep **Nouveau graphe**, **Importer**, opening a graph into `Éditeur`, and **Supprimer**.

8. **`src/screens/SettingsScreen.js`**
   - Remove the **Compte** (profile/logout) section and `useAuthStore` / `logout`.
   - Remove the **Serveur API** (URL input + health test) section and `healthAPI` / `setBaseURL` / `getServerUrl` / `setServerUrl`.
   - Keep **Apparence** (`Système` / `Clair` / `Sombre` theme selector) and **À propos** (updated to reflect personal offline app).
   - Optional: add a local data section (e.g., graph count or *"Effacer le brouillon"*).

9. **`src/screens/AnalyseScreen.js`, `ShortestPathScreen.js`, `ColoringScreen.js`, `HistoryScreen.js`**
   - Remove `useAuthStore` and `userId` from all `saveHistory()` / `getHistory()` calls (or remove `saveHistory` calls altogether if History is dropped — see Section 5).

### D. Dependencies & Config
10. **`package.json`**
    - Remove dependencies:
      - `axios` (no HTTP requests)
      - `expo-secure-store` (no JWT storage)
      - `graphology` *(optional cleanup — already unused in `src/`)*
    - Remove `"^expo-secure-store$"` from Jest `moduleNameMapper`.

11. **`app.json`**
    - Remove `"expo-secure-store"` from the `expo.plugins` array.

### E. Tests (`src/__tests__/`)
12. **`src/__tests__/graphRepository.test.js`**
    - Remove the `publication state` test block and imports of `markGraphPublishing` / `markGraphPublished` / `markGraphPublicationFailed`.
    - Update `INSERT INTO saved_graphs` mock params to match the simplified columns.
13. **`src/__tests__/historyRepository.test.js`** *(if History is kept)*
    - Remove multi-user isolation tests and owner-required rejection test; test simple local `saveHistory` + `getHistory`.
    - *(Or delete this test file if History is removed.)*
14. **All algorithm & model tests remain untouched and green:**
    - `model.test.js`, `parser.test.js`, `validate.test.js`, `properties.test.js`, `shortestPath.test.js`, `coloring.test.js`, `robustness.test.js`.

---

## 4. What Stays Untouched (Core Value Preserved)

- **Canonical Graph Model & Parsers:** `src/graph/model.js`, `parser.js`, `validate.js`
- **All Graph Algorithms:** `src/algorithms/properties.js`, `dijkstra.js`, `bellmanFord.js`, `coloring.js`
- **Interactive Whiteboard Editor:** `src/screens/EditorScreen.js`, `src/components/GraphCanvas.js`
- **Modern Precision Lab Design System:** `src/theme/tokens.js`, `useTheme.js`, `src/store/themeStore.js`, `src/components/ui/Primitives.js`
- **Algorithm Stores:** `src/store/graphStore.js`, `src/store/shortestPathStore.js`

---

## 5. Key Decisions to Confirm Before Implementing

Before touching any code, please confirm these **3 quick choices**:

1. **Calculation History (`computation_history` + `HistoryScreen.js`):**
   - **Option A (Recommended):** Keep local `Historique` tab (simplified without `user_id`) so you can still review past Dijkstra/Bellman-Ford/Analysis runs offline.
   - **Option B (Strict Graphs-Only):** Remove `computation_history`, `historyRepository.js`, and `HistoryScreen.js` completely so SQLite **only** stores `saved_graphs` (plus `graph_drafts` and `app_settings` for theme).
2. **Editor Auto-Save Drafts (`graph_drafts`):**
   - Keep `graph_drafts` so unsaved edits aren't lost if the app closes (recommended), or remove it too?
3. **True 100% Offline Graph Canvas (Optional Bonus):**
   - Currently `src/components/GraphCanvas.js` loads Cytoscape.js from a CDN (`cdnjs.cloudflare.com`). Since the app is becoming a 100% local offline personal tool, would you also like to bundle Cytoscape locally so the canvas works with zero internet?

---

## 6. Recommended Execution Order (When You Give the Green Light)

1. Delete `backend/` and all removed auth/API/collection/session files.
2. Clean up `package.json` (`axios`, `expo-secure-store`) and `app.json` plugins.
3. Simplify `src/db/migrations.js`, `graphRepository.js`, `settingsRepository.js` (and `historyRepository.js` if kept).
4. Update `App.js` and `src/navigation/AppNavigator.js` to launch directly into `MainTabNavigator`.
5. Update `MyGraphsScreen.js`, `SettingsScreen.js`, and the algorithm screens to remove all auth/server/publish references.
6. Update Jest tests (`graphRepository.test.js`, `historyRepository.test.js`) and documentation (`README.md`, `documentation/architecture.md`).
7. Run `npm test` and `npx expo lint` to verify 0 errors and 100% green tests.
