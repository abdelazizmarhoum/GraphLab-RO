# GraphLab RO

**GraphLab RO** is a **100% local, offline-first mobile application** built with **React Native (Expo)** and **SQLite** for studying, visualizing, and verifying **Operations Research (Recherche Opérationnelle)** algorithms — from Graph Theory fundamentals and shortest paths to minimum spanning trees, maximum flow, and graph coloring.

> Built by **Marhoum Abdelaziz** · [github.com/abdelazizmarhoum](https://github.com/abdelazizmarhoum)

---

## Table of Contents

1. [Why GraphLab RO?](#why-graphlab-ro)
2. [Feature Overview](#feature-overview)
3. [Algorithms & Capabilities](#algorithms--capabilities)
4. [Interactive Whiteboard & Design System](#interactive-whiteboard--design-system)
5. [Architecture & Tech Stack](#architecture--tech-stack)
6. [Canonical Graph Model & Textual Import](#canonical-graph-model--textual-import)
7. [Local SQLite Persistence](#local-sqlite-persistence)
8. [Project Structure](#project-structure)
9. [Getting Started](#getting-started)
10. [Testing & Quality](#testing--quality)
11. [Known Limits](#known-limits)

---

## Why GraphLab RO?

- **100% Offline-First:** Every algorithm, SQLite database, and even **Cytoscape.js** itself is bundled locally inside the app — zero backend server, zero login wall, and zero internet required.
- **Built for Learning & Verification:** Rather than only printing a final number, every algorithm produces step-by-step pedagogical traces (cumulative Dijkstra/Bellman-Ford tables, explicit relaxation formulas, live edge-by-edge Kruskal/Prim tree construction, live `f/c` and residual $G_f$ flow views).
- **Mobile-First Precision UI:** Modern Precision Lab design system with **System / Light / Dark** themes, 1-tap vertex pickers, full-screen table viewer, and native report sharing.

---

## Feature Overview

### 1. Graph Library (`Mes Graphes`)
- Local **SQLite** library of all your saved graphs.
- Live **search bar** and quick **filter chips** (`Tous`, `Orienté`, `Non orienté`, `Valué`).
- **Duplicate**, **open**, and **delete** saved graphs.
- **Smart Graph Generator** (`Générer`) to create standard graphs in one tap:
  - Complete graph $K_5$
  - Cycle graph $C_6$
  - Complete bipartite graph $K_{3,3}$
  - Random connected weighted graph (6 vertices)
  - Random weighted DAG (6 vertices — ideal for topological sort & flow networks)
- **5 Built-in Course Examples** (`Exemples`) covering all combinations (*Directed/Undirected × Weighted/Unweighted* + *Max-Flow network*), displayed automatically on an empty library and accessible anytime from the quick bar.

### 2. Interactive Graph Editor (`Éditeur`)
- Powered by **Cytoscape.js** bundled locally inside a WebView (`src/assets/cytoscapeBundle.js`).
- **4 interaction modes:** `Vue` (pan/zoom/edit weight), `Sommet` (tap canvas to add vertex), `Arête` (tap two vertices to connect), `Suppr` (tap any vertex or edge to delete).
- **Pro controls:**
  - **Undo / Redo** history stack (up to 30 states).
  - **Tap an existing edge** in `Vue` mode to edit its weight directly.
  - **Tap the graph title pill** to rename the graph anytime.
  - **Fit to screen** and **4 layout engines** (`Force / Cose`, `Cercle`, `Grille`, `Hiérarchique DAG`).
  - **Edge-list textual import** (`A-B`, `A->B`, `A-B:4`, `A->B:-2`).
  - **Auto-save drafts** every 5 seconds to SQLite so unsaved work is never lost.
  - **Share / Export** any graph as a clean edge list via the native OS share sheet.

---

## Algorithms & Capabilities

| Module | Algorithms / Features | Highlights |
|---|---|---|
| **Analyse** | Order $\|V\|$, Size $\|E\|$, Degrees (in/out/total, loop = 2), $\Delta(G)$, Simple/Multigraph, Connectivity, Completeness, Neighbors, BFS Path Finder, Cycle/Circuit Detection, Eulerian / Semi-Eulerian, Hamiltonian Path & Cycle, **Topological Sort (Kahn)**, **Strongly Connected Components (Tarjan)** | Strict **0/1 Adjacency Matrix** + separate **Weight Matrix** for weighted graphs; wrapped vertex chips prevent card overflow |
| **Plus Court Chemin** | **Dijkstra**, **Bellman-Ford**, **Floyd–Warshall** | Supports **both directed & undirected** weighted graphs; cumulative textbook iteration table (`Init`, `1`, `2`, …) with full-screen modal; structured relaxation cards (`min{...}`) with Bellman-Ford `Mises à jour / Tous les arcs` filter; negative-cycle detection; collapsible live graph preview; Floyd–Warshall $D^{(k)}$ matrices with tap-to-reconstruct path; shareable study report |
| **Arbre Couvrant (ACM)** | **Kruskal** (Union-Find) & **Prim** (cut growth) | Starts with vertices only (0 edges) and builds the tree **live edge-by-edge** on the canvas; accepted edges appear in Emerald/Cyan while cycle-forming edges preview in dashed Red; full playback controls (`⏮`, `‹`, `Lecture/Pause`, `›`, `⏭`) + quick step pills; handles disconnected graphs (Minimum Spanning Forest) & negative weights |
| **Flot Maximal** | **Edmonds–Karp (BFS)** & **Ford–Fulkerson (DFS)** | Edge-indexed flow tracking (safe for antiparallel edges $u \to v$ and $v \to u$); live **2-mode canvas** switching between **Network (`f/c`)** and **Residual Graph (`G_f`)** with dashed reverse undo arcs; step-by-step augmenting path, bottleneck $\Delta$, flow-update cards, **Flow Conservation** check, and **Min-Cut ($S, T$)** verification |
| **Coloration** | **Exact Backtracking Coloring** & **Exam Conflict Scheduling** | Computes exact chromatic number $\chi(G)$ and color classes (stable sets), paints nodes on the whiteboard canvas, and generates conflict-free exam schedules by period |

---

## Interactive Whiteboard & Design System

- **Theme Engine (`src/theme/`):** Modern Precision Lab palette featuring **Indigo (`#4F46E5` / `#6366F1`)** and **Cyan (`#0891B2` / `#22D3EE`)** accents with semantic Emerald, Amber, and Rose indicators.
- **Light / Dark / System Mode:** Persisted in SQLite (`app_settings`), synchronized automatically across React Navigation, native StatusBar, and the Cytoscape dot-grid whiteboard canvas.
- **Reusable UI Primitives (`src/components/ui/`):** `Card`, `Button`, `Badge`, `SegmentedControl`, `SectionHeader`, `Banner`, `EmptyState`, and `VertexPicker`.

---

## Architecture & Tech Stack

```text
GraphLab RO (100% Local Expo / React Native App)
├── App.js                        → SQLiteProvider + migrations + theme hydration
├── Navigation (React Navigation) → Bottom Tabs (Graphes, Paramètres)
│                                   └── GraphesStack (MesGraphes → Éditeur → 5 Algorithm Screens)
├── State (Zustand)               → graphStore (with Undo/Redo), shortestPathStore, themeStore
├── Core Graph Engine             → model.js, parser.js, validate.js, examples.js, generator.js
├── Algorithms (Pure JS)          → properties, dijkstra, bellmanFord, floydWarshall,
│                                   kruskal, prim, fordFulkerson, coloring
├── Visualization                 → GraphCanvas (WebView + offline Cytoscape.js bundle)
└── Local Storage (expo-sqlite)   → graphlab.db (saved_graphs, graph_drafts, app_settings)
```

| Layer | Technology |
|---|---|
| Framework | Expo (`~58.1.4`), React Native (`0.88.2`), React (`19.3.0`) |
| Language | JavaScript (ES Modules, 100% functional components & hooks) |
| Navigation | `@react-navigation/native`, `@react-navigation/stack`, `@react-navigation/bottom-tabs` |
| State Management | `zustand` (`^5.1.0`) |
| Local Database | `expo-sqlite` (`~58.0.19`) |
| Visualization | `react-native-webview` + bundled `cytoscape@3.29.2` |
| Icons | `@expo/vector-icons` (`Ionicons`) |
| Testing & Lint | `jest` (`^30.5.2`), `babel-jest`, `eslint` + `eslint-config-expo` |

---

## Canonical Graph Model & Textual Import

Every module (editor, parsers, validators, algorithms, SQLite, and Cytoscape canvas) uses the same immutable graph contract (`src/graph/model.js`):

```json
{
  "directed": true,
  "weighted": true,
  "vertices": ["E", "A", "B", "C", "D", "S"],
  "edges": [
    { "from": "E", "to": "A", "weight": 3 },
    { "from": "E", "to": "B", "weight": 1 }
  ]
}
```

- `weight` is `null` for unweighted graphs.
- Self-loops and parallel edges (multigraphs) are supported and flagged by `validateGraph()`.

### Supported Edge-List Import Syntax
```text
# Comments and blank lines are ignored
A-B        # Undirected, unweighted
A->B       # Directed, unweighted
A-B:4      # Undirected, weighted
A->B:-2    # Directed, weighted (negative weights supported for Bellman-Ford / Floyd–Warshall)
```

---

## Local SQLite Persistence

Database file: `graphlab.db` (managed automatically on startup by `src/db/migrations.js` using WAL mode).

| Table | Purpose |
|---|---|
| `saved_graphs` | Stores user graphs (`id`, `name`, `directed`, `weighted`, `vertices_json`, `edges_json`, `created_at`, `updated_at`) |
| `graph_drafts` | Single-row editor auto-save (`draft-current`) for crash/exit recovery |
| `app_settings` | Local preferences (`theme`: `system` / `light` / `dark`, `language`: `fr`) |

---

## Project Structure

```text
.
├── App.js                              # Root entry point (SQLiteProvider + theme bootstrap)
├── app.json                            # Expo configuration & custom icons
├── assets/                             # Custom GraphLab RO icons & favicon
├── documentation/                      # Architecture notes, migration & enhancement plans
└── src/
    ├── algorithms/
    │   ├── properties.js               # Ch.1 properties, 0/1 & weight matrices, topo sort, Tarjan SCC
    │   ├── dijkstra.js                 # Dijkstra with cumulative educational trace & relaxation formulas
    │   ├── bellmanFord.js              # Bellman-Ford with relaxation passes & negative-cycle detection
    │   ├── floydWarshall.js            # All-pairs shortest paths D^(k) & path reconstruction
    │   ├── kruskal.js                  # Kruskal MST (Union-Find) with step-by-step trace
    │   ├── prim.js                     # Prim MST with step-by-step boundary edge trace
    │   ├── fordFulkerson.js            # Edmonds–Karp (BFS) & Ford–Fulkerson (DFS) + Min-Cut
    │   └── coloring.js                 # Exact backtracking coloring & exam scheduling
    ├── assets/
    │   └── cytoscapeBundle.js          # Offline-bundled Cytoscape.js 3.29.2
    ├── components/
    │   ├── GraphCanvas.js              # Interactive whiteboard WebView bridge
    │   └── ui/
    │       ├── Primitives.js           # Card, Button, Badge, SegmentedControl, Banner, EmptyState
    │       └── VertexPicker.js         # 1-tap horizontal vertex selector pills
    ├── db/
    │   ├── migrations.js               # Idempotent SQLite schema migrations
    │   ├── graphRepository.js          # CRUD for saved_graphs & graph_drafts
    │   └── settingsRepository.js       # Theme & app settings persistence
    ├── graph/
    │   ├── model.js                    # Canonical graph operations (immutable)
    │   ├── parser.js                   # Edge-list & adjacency-matrix parsers
    │   ├── validate.js                 # Structural & weight validation
    │   ├── examples.js                 # 5 built-in course graphs
    │   └── generator.js                # K_n, C_n, K_{m,n}, random weighted, random DAG generators
    ├── navigation/
    │   └── AppNavigator.js             # Themed Bottom Tabs + Graphes Stack
    ├── screens/
    │   ├── MyGraphsScreen.js           # Library, search/filter, duplicate, generator & examples
    │   ├── EditorScreen.js             # Visual whiteboard editor + Undo/Redo + edge-list import
    │   ├── AnalyseScreen.js            # Properties, DAG/SCC, 0/1 adjacency & weight matrices
    │   ├── ShortestPathScreen.js       # Dijkstra, Bellman-Ford, Floyd–Warshall + fullscreen table
    │   ├── KruskalScreen.js            # Live step-by-step Kruskal & Prim MST builder
    │   ├── FordFulkersonScreen.js      # Live f/c & residual G_f Max-Flow + Min-Cut verifier
    │   ├── ColoringScreen.js           # Exact graph coloring & exam conflict scheduler
    │   └── SettingsScreen.js           # Theme switcher, local draft cleanup, About & author link
    ├── store/
    │   ├── graphStore.js               # Active graph + Undo/Redo history stack
    │   ├── shortestPathStore.js        # Shortest-path playback state
    │   └── themeStore.js               # System / Light / Dark mode store
    ├── theme/
    │   ├── tokens.js                   # Light & Dark color tokens, typography, spacing, shadows
    │   └── useTheme.js                 # Theme resolver hook
    ├── utils/
    │   └── exporters.js                # Edge-list, JSON, and study-report formatters
    ├── __mocks__/                      # Jest mocks for expo-sqlite & uuid
    └── __tests__/                      # 13 Jest test suites (126 unit tests)
```

---

## Getting Started

### Prerequisites
- **Node.js 20+**
- **Expo Go** on Android/iOS (or an Android/iOS emulator)

### Installation & Run
```bash
npm install
npm start          # Starts Metro bundler (scan QR code with Expo Go)
npm run android    # Launch on Android emulator/device
npm run ios        # Launch on iOS simulator/device
npm run web        # Launch in web browser
```

### Useful Commands
```bash
npm test           # Run all 13 Jest test suites
npm run test:watch # Run Jest in watch mode
npm run lint       # Run Expo ESLint check
```

---

## Testing & Quality

- **Unit Tests (`npm test`):** **13 test suites · 126 passing tests** covering graph model, parsers, validators, SQLite repositories, Ch.1 properties (including topological sort & SCCs), Dijkstra, Bellman-Ford, Floyd–Warshall, Kruskal, Prim, Ford–Fulkerson / Edmonds–Karp, exact coloring, exam scheduling, graph generators, exporters, and robustness edge cases.
- **Linting (`npm run lint`):** **0 errors, 0 warnings** via `eslint-config-expo`.

---

## Known Limits

- **Hamiltonian Search & Exact Graph Coloring:** Bounded to **12 vertices maximum** (exponential backtracking) to guarantee instant responsiveness on mobile devices; larger graphs display an explicit notice.
- **Ford–Fulkerson DFS Guard:** Capped at 500 iterations to prevent non-termination on pathological DFS capacity patterns (default **Edmonds–Karp BFS** is guaranteed polynomial $O(|V||E|^2)$).
