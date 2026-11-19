# Phase 1 — Fondations du projet

**Durée :** Semaine 1  
**Statut :** ✅ Terminée  
**Tests :** 38/38 ✅

---

## Objectif

Mettre en place le socle technique des deux projets (client mobile et serveur backend) : modèle de données canonique du graphe, validation, schémas de base de données, stores Zustand, et configuration Jest. Les phases suivantes s'appuient entièrement sur ce travail.

---

## Ce qui a été fait

### 1. Structure des dossiers

**Client (`/`) :**
```
src/
├── algorithms/        # Algorithmes (Phases 4–6)
├── components/        # Composants UI réutilisables (Phases 3+)
├── db/                # Accès SQLite — migrations et repositories
├── graph/             # Modèle canonique et validation
├── navigation/        # Navigateurs React Navigation (Phase 2)
├── screens/           # Écrans de l'application (Phase 2+)
├── store/             # Stores Zustand
├── utils/             # Utilitaires (API, services)
├── __mocks__/         # Mocks Jest pour modules natifs
└── __tests__/         # Tests unitaires
```

**Backend (`backend/`) :**
```
backend/
├── src/
│   ├── db/            # Pool PostgreSQL, schema SQL, script de migration
│   ├── middleware/    # Middleware JWT
│   ├── routes/        # Endpoints Express
│   └── server.js      # Point d'entrée
├── .env.example       # Template de configuration
└── package.json       # Dépendances backend
```

---

### 2. Modèle canonique du graphe — `src/graph/model.js`

Format JSON unique partagé entre l'éditeur, les parseurs, les algorithmes, SQLite, le serveur et le visualiseur.

**Structure :**
```json
{
  "directed": true,
  "weighted": true,
  "vertices": ["E", "B", "A", "C"],
  "edges": [
    { "from": "E", "to": "B", "weight": 1 },
    { "from": "B", "to": "A", "weight": 2 }
  ]
}
```

**Fonctions exportées :**

| Fonction | Description |
|---|---|
| `createGraph(directed, weighted)` | Crée un graphe vide |
| `addVertex(graph, id)` | Ajoute un sommet (sans doublon) |
| `removeVertex(graph, id)` | Supprime un sommet et toutes ses arêtes incidentes |
| `addEdge(graph, from, to, weight)` | Ajoute une arête/arc (boucles et doublons autorisés) |
| `removeEdge(graph, from, to)` | Supprime la première occurrence correspondante |
| `serializeGraph(graph)` | Sérialise en JSON (pour SQLite / API) |
| `deserializeGraph(json)` | Désérialise depuis JSON |
| `isEmpty(graph)` | Vrai si aucun sommet |
| `order(graph)` | Nombre de sommets |
| `size(graph)` | Nombre d'arêtes |

**Règles de conception :**
- Toutes les fonctions sont **immuables** (retournent un nouvel objet, ne mutent pas).
- Les boucles (`from === to`) sont autorisées (multigraphe).
- Le poids est forcé à `null` si le graphe n'est pas valué, même si un poids est passé.

---

### 3. Validation — `src/graph/validate.js`

Trois validateurs indépendants, chacun retournant `{ valid, errors, warnings }`.

#### `validateGraph(graph)`
Valide un objet GraphModel complet. Vérifie :
- Présence et types des champs obligatoires (`directed`, `weighted`, `vertices`, `edges`)
- Identifiants de sommets non vides et uniques
- Arêtes référençant uniquement des sommets existants
- Poids présents et numériques si le graphe est valué (les poids négatifs sont acceptés — nécessaires pour Bellman-Ford)
- Boucles signalées en avertissement (non bloquantes)
- Arcs dupliqués signalés en avertissement (non bloquants)
- Arcs symétriques redondants signalés si graphe non orienté

#### `validateAdjacencyMatrix(matrix, directed)`
Valide une matrice d'adjacence brute (tableau de tableaux). Vérifie :
- Tableau non vide
- Matrice carrée (toutes les lignes ont la même longueur que le nombre de lignes)
- Valeurs numériques ≥ 0
- Symétrie si graphe non orienté

#### `validateEdgeList(lines)`
Valide une liste de déclarations d'arêtes textuelles. Formats acceptés :
```
A-B          → non orienté, non valué
A->B         → orienté, non valué
A-B:4        → non orienté, valué
A->B:-2      → orienté, valué (poids négatif OK)
# commentaire → ignoré
             → ligne vide ignorée
```

---

### 4. Migrations SQLite — `src/db/migrations.js`

Initialise la base de données locale `graphlab.db` avec toutes les tables nécessaires. Idempotent (`CREATE TABLE IF NOT EXISTS`).

**Tables créées :**

| Table | Rôle |
|---|---|
| `saved_graphs` | Graphes personnels de l'utilisateur (id, name, directed, weighted, vertices_json, edges_json, source, remote_id, timestamps) |
| `computation_history` | Historique des calculs (graph_snapshot, type, params, result, trace) |
| `graph_drafts` | Sauvegarde automatique de l'éditeur |
| `session` | Session utilisateur active (1 seule ligne, JWT, expiration) |
| `app_settings` | URL du serveur, thème, langue (valeurs par défaut insérées à l'init) |

**PRAGMAs activés :**
- `journal_mode = WAL` (écriture sans blocage)
- `foreign_keys = ON`

---

### 5. Stores Zustand

#### `src/store/graphStore.js`
État global du graphe en cours d'édition.

| État | Type | Description |
|---|---|---|
| `graph` | GraphModel | Graphe courant |
| `isDirty` | boolean | Modifications non sauvegardées |
| `graphName` | string | Nom du graphe |
| `savedId` | string \| null | ID SQLite si sauvegardé |

Actions : `loadGraph`, `newGraph`, `setDirected`, `setWeighted`, `addVertex`, `removeVertex`, `addEdge`, `removeEdge`, `setGraphName`, `markSaved`.

#### `src/store/authStore.js`
État global d'authentification.

| État | Type | Description |
|---|---|---|
| `user` | object \| null | Utilisateur connecté |
| `token` | string \| null | JWT courant |
| `isAuthenticated` | boolean | Connexion active |
| `isLoading` | boolean | Chargement initial depuis SQLite |

Actions : `login`, `logout`, `setLoaded`, `updateUser`.

---

### 6. Backend Express — `backend/src/`

#### Schéma PostgreSQL — `src/db/schema.sql`

```sql
-- Table users
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name          TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table graphs (collection partagée)
CREATE TABLE IF NOT EXISTS graphs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  author_name   TEXT NOT NULL,
  title         TEXT NOT NULL,
  description   TEXT,
  directed      BOOLEAN NOT NULL,
  weighted      BOOLEAN NOT NULL,
  vertices_json JSONB NOT NULL,
  edges_json    JSONB NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_graphs_created ON graphs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_graphs_author  ON graphs (author_id);
```

#### Pool de connexions — `src/db/pool.js`
Instance `pg.Pool` configurée depuis `DATABASE_URL` (variable d'environnement).

#### Script de migration — `src/db/migrate.js`
Lit `schema.sql` et l'exécute contre la base cible.
```bash
npm run db:migrate
```

#### Middleware JWT — `src/middleware/auth.js`
`verifyToken` : extrait le Bearer token, vérifie la signature avec `JWT_SECRET`, injecte `req.user = { id, email, name }`.

#### Routes auth — `src/routes/auth.js`

| Méthode | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Inscription — hachage bcrypt, création user, retour JWT |
| POST | `/api/auth/login` | Connexion — vérification bcrypt, retour JWT |
| GET | `/api/auth/me` | Profil de l'utilisateur connecté (Bearer requis) |

#### Routes collection — `src/routes/graphs.js`

| Méthode | Route | Description |
|---|---|---|
| GET | `/api/graphs?limit&offset` | Liste paginée des graphes publics |
| GET | `/api/graphs/:id` | Détail d'un graphe |
| POST | `/api/graphs` | Publication d'un graphe (Bearer requis) |

#### Serveur — `src/server.js`
- CORS configurable via `CORS_ORIGINS`
- `GET /api/health` → `{ status, version, time }`
- Handler 404 et gestionnaire d'erreurs global
- Écoute sur `PORT` (défaut : 3000)

#### Variables d'environnement — `.env.example`
```
DATABASE_URL=postgresql://user:password@localhost:5432/graphlab_ro
JWT_SECRET=...
JWT_EXPIRES_IN=7d
PORT=3000
CORS_ORIGINS=*
```

---

### 7. Configuration Jest — `package.json` + `babel.config.js`

- Environnement `node` (pas de DOM)
- Transformation via `babel-jest` avec les plugins `@babel/plugin-transform-*` disponibles
- `moduleNameMapper` : redirige `expo-sqlite` et `expo-secure-store` vers des mocks dans `src/__mocks__/`
- `transformIgnorePatterns` : transpile `graphology` et `zustand` (modules ESM)
- Scripts : `npm test` et `npm run test:watch`

---

### 8. Dépendances installées

**Client :**
```
graphology, zustand, @react-navigation/native, @react-navigation/stack,
@react-navigation/bottom-tabs, expo-sqlite, expo-secure-store, axios,
react-native-screens, react-native-safe-area-context,
react-native-gesture-handler, react-native-reanimated
```

**Backend :**
```
express, pg, jsonwebtoken, bcrypt, cors, dotenv, uuid
devDependencies: nodemon
```

---

### 9. Tests — 38 tests, tous verts

#### `src/__tests__/model.test.js` (21 tests)
- `createGraph` : valeurs par défaut, options
- `addVertex` : ajout, déduplication, ordre d'insertion
- `removeVertex` : suppression du sommet et de ses arêtes, cas absent
- `addEdge` : non valué, valué, poids ignoré si non valué, boucles
- `removeEdge` : première occurrence, cas absent
- Sérialisation : round-trip sans perte
- Helpers : `isEmpty`, `order`, `size`

#### `src/__tests__/validate.test.js` (17 tests)
- `validateGraph` : structure, sommets dupliqués/vides, arêtes invalides, boucles, arcs dupliqués, poids manquants, poids négatifs, symétrie
- `validateAdjacencyMatrix` : matrice valide, non carrée, non symétrique, valeur négative
- `validateEdgeList` : formats valides, format invalide, poids négatifs

---

## Fichiers créés

```
src/graph/model.js
src/graph/validate.js
src/db/migrations.js
src/store/graphStore.js
src/store/authStore.js
src/__mocks__/expo-sqlite.js
src/__mocks__/expo-secure-store.js
src/__tests__/model.test.js
src/__tests__/validate.test.js
backend/src/server.js
backend/src/db/pool.js
backend/src/db/schema.sql
backend/src/db/migrate.js
backend/src/middleware/auth.js
backend/src/routes/auth.js
backend/src/routes/graphs.js
backend/.env.example
backend/package.json
app.json             (mis à jour : slug graphlab-ro, plugins expo-sqlite/secure-store)
package.json         (mis à jour : nom, scripts test, config Jest, devDependencies)
babel.config.js      (nouveau)
```
