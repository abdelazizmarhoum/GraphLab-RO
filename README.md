# GraphLab RO

Application mobile d'aide à l'apprentissage de la **Recherche Opérationnelle**
(Théorie des graphes — Ch.1, et Plus court chemin — Ch.2), projet React Native (Expo)
avec un serveur Express/PostgreSQL pour l'authentification et la collection partagée.

## Ce que fait l'application

- Construire un graphe : éditeur visuel ou saisie textuelle (liste d'arêtes, matrice d'adjacence)
- Analyser ses propriétés (M1/M2) : ordre, degrés, simple/multigraphe, connexité,
  complétude, eulérien/semi-eulérien, hamiltonien, matrice d'adjacence
- Exécuter **Dijkstra** et **Bellman-Ford** (M4) avec tableau d'itérations pas à pas,
  au format exact du cours, et détection des circuits négatifs
- Colorer un graphe et planifier des examens (M3)
- Conserver graphes et historique **localement (SQLite)** — utilisable hors ligne
- Publier / parcourir une **collection partagée** de graphes (serveur)

Tous les calculs sont exécutés côté client. Le serveur ne sert qu'à l'authentification
et à la collection partagée ; il ne calcule jamais aucun algorithme.

## Structure du dépôt

```
.
├── App.js                    # point d'entrée Expo (initialise SQLite au démarrage)
├── index.js                  # registerRootComponent
├── app.json                  # configuration Expo
├── src/
│   ├── graph/
│   │   ├── model.js          # format canonique du graphe + opérations immuables
│   │   ├── parser.js         # listes d'arêtes et matrices d'adjacence
│   │   └── validate.js       # validation graphe / matrice / liste d'arêtes
│   ├── components/
│   │   └── GraphCanvas.js    # visualisation Cytoscape dans une WebView
│   ├── db/
│   │   ├── migrations.js     # schéma SQLite complet (5 tables)
│   │   └── graphRepository.js# CRUD graphes locaux et brouillons
│   ├── store/
│   │   ├── authStore.js      # session, token, utilisateur (Zustand)
│   │   └── graphStore.js     # graphe courant, dirty flag (Zustand)
│   ├── __mocks__/            # mocks expo-sqlite / expo-secure-store pour Jest
│   └── __tests__/            # tests unitaires (Jest)
├── backend/
│   ├── .env.example          # variables d'environnement du serveur
│   └── src/
│       ├── server.js         # application Express
│       ├── routes/           # auth.js, graphs.js
│       ├── middleware/auth.js# vérification JWT
│       └── db/
│           ├── pool.js       # pool PostgreSQL
│           ├── schema.sql    # schéma PostgreSQL (users, graphs)
│           └── migrate.js    # applique schema.sql (npm run db:migrate)
├── docx.txt                  # cahier des charges v1.0 (Livrable 1)
└── PHASES.txt                # plan de développement par phases
```

## Format canonique du graphe

Unique contrat entre l'éditeur, les parseurs, les algorithmes, SQLite, le serveur
et le visualiseur :

```json
{
  "directed": true,
  "weighted": true,
  "vertices": ["E", "B", "A", "C", "D", "S"],
  "edges": [{ "from": "E", "to": "B", "weight": 1 }]
}
```

`weight` vaut `null` lorsque le graphe n'est pas valué.

## Prérequis

- Node.js 20+ (testé avec Node 24)
- L'application Expo Go sur Android/iOS, ou un émulateur
- PostgreSQL 13+ (uniquement pour le serveur)

## Client (application mobile)

```bash
npm install
npm start          # démarre Expo (QR code pour Expo Go)
npm run android    # ouvre sur Android
npm run ios        # ouvre sur iOS
npm run web        # ouvre dans le navigateur
npm test           # tests unitaires Jest
```

Les migrations SQLite (`src/db/migrations.js`) sont exécutées automatiquement au
démarrage de l'application (`App.js` → `initDatabase()`).

Base locale `graphlab.db`, tables : `saved_graphs`, `computation_history`,
`graph_drafts`, `session`, `app_settings`.

## Serveur (backend/)

```bash
cd backend
npm install
cp .env.example .env     # puis renseigner DATABASE_URL et JWT_SECRET
npm run db:migrate       # crée les tables users et graphs
npm start                # http://localhost:3000
```

Variables d'environnement (voir `backend/.env.example`) :

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | chaîne de connexion PostgreSQL |
| `JWT_SECRET` | secret de signature des tokens (long et aléatoire) |
| `JWT_EXPIRES_IN` | durée de vie du token (par défaut `7d`) |
| `PORT` | port d'écoute (par défaut `3000`) |
| `CORS_ORIGINS` | origines autorisées, `*` ou liste séparée par des virgules |

### Endpoints

| Méthode | Route | Rôle |
|---|---|---|
| POST | `/api/auth/register` | inscription → `{ token, user }` |
| POST | `/api/auth/login` | connexion → `{ token, user }` |
| GET | `/api/auth/me` | utilisateur courant (Bearer) |
| GET | `/api/graphs?limit&offset` | collection paginée |
| GET | `/api/graphs/:id` | détail d'un graphe |
| POST | `/api/graphs` | publication (Bearer) |
| GET | `/api/health` | état du serveur |

Codes d'erreur : `INVALID_INPUT`, `UNAUTHORIZED`, `INVALID_CREDENTIALS`,
`NOT_FOUND`, `EMAIL_TAKEN`, `INTERNAL_ERROR`.

## Schémas de base de données

- Client (SQLite) : `src/db/migrations.js`
- Serveur (PostgreSQL) : `backend/src/db/schema.sql`

## Limites documentées

Recherche hamiltonienne et coloration exacte : **12 sommets maximum**
(backtracking borné). Au-delà, un message explicite invite à réduire le graphe.

## Documents du projet

- `docx.txt` — cahier des charges v1.0 (spécifications fonctionnelles et techniques)
- `PHASES.txt` — plan de développement en 9 phases
- `documentation/phase1.md` — fondations du projet (terminée)
- `documentation/phase2.md` — authentification et collection (terminée)
- `documentation/phase3.md` — éditeur, import et persistance locale (terminée)
- `documentation/phase4.md` — propriétés des graphes et matrice d'adjacence (terminée)
- `documentation/phase5.md` — Dijkstra, Bellman-Ford et traces d'itérations (terminée)
- `documentation/phase6.md` — coloration exacte et planification d'examens (terminée)
- `documentation/phase7.md` — historique, collection partagée et intégration (terminée)
- `documentation/phase8.md` — tests, robustesse et mode hors ligne (terminée)
- `documentation/phase9.md` — documentation finale et présentation (terminée)
- `documentation/architecture.md` — architecture technique et contrat API
- `documentation/guide-utilisateur.md` — guide des écrans et des workflows
- `documentation/scenarios-demo.md` — scénarios de démonstration
- `documentation/repartition-taches.md` — répartition des livrables
- `documentation/remediation-problems.md` — analyse et instructions pour les problèmes de test utilisateur

## État d'avancement

- ✅ Phase 1 — Fondations
- ✅ Phase 2 — Authentification et collection serveur
- ✅ Phase 3 — Éditeur de graphe, import textuel et sauvegarde locale
- ✅ Phase 4 — Analyse des propriétés et matrice d'adjacence
- ✅ Phase 5 — Dijkstra et Bellman-Ford
- ✅ Phase 6 — Coloration et planification d'examens
- ✅ Phase 7 — Historique, collection partagée et intégration
- ✅ Phase 8 — Tests, robustesse et mode hors ligne
- ✅ Phase 9 — Documentation et présentation finale
