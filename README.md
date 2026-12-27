# GraphLab RO

**GraphLab RO** is a **100% local, offline-first mobile application** built with **React Native (Expo)** and **SQLite** for studying, visualizing, and verifying **Operations Research (Recherche Opérationnelle)** algorithms — from Graph Theory fundamentals and shortest paths to minimum spanning trees, maximum flow, graph coloring, AI-powered image scanning, and academic PDF report generation.

> Built by **Marhoum Abdelaziz** · [github.com/abdelazizmarhoum](https://github.com/abdelazizmarhoum)

---

## Table of Contents

1. [Why GraphLab RO?](#why-graphlab-ro)
2. [Feature Overview](#feature-overview)
3. [Algorithms & Capabilities](#algorithms--capabilities)
4. [AI Graph Scanner (BYOK Gemini Vision)](#ai-graph-scanner-byok-gemini-vision)
5. [Academic PDF Reports](#academic-pdf-reports)
6. [Interactive Whiteboard & Design System](#interactive-whiteboard--design-system)
7. [Architecture & Tech Stack](#architecture--tech-stack)
8. [Canonical Graph Model & Textual Import](#canonical-graph-model--textual-import)
9. [Local SQLite Persistence](#local-sqlite-persistence)
10. [Project Structure](#project-structure)
11. [Getting Started](#getting-started)
12. [Building & Distribution (APK & Expo Go)](#building--distribution-apk--expo-go)
13. [Testing & Quality](#testing--quality)
14. [Known Limits](#known-limits)

---

## Why GraphLab RO?

- **100% Offline-First:** Every algorithm, SQLite database, PDF generator, and even **Cytoscape.js** itself is bundled locally inside the app — zero backend server, zero login wall, and zero internet required *(only the optional AI image scanner uses internet via your own key)*.
- **Built for Learning & Verification:** Rather than only printing a final number, every algorithm produces step-by-step pedagogical traces (cumulative Dijkstra/Bellman-Ford tables, explicit relaxation formulas, live edge-by-edge Kruskal/Prim tree construction, live `f/c` and residual $G_f$ flow views).
- **Mobile-First Precision UI:** Modern Precision Lab design system with **System / Light / Dark** themes, custom app icon & splash screen, Android safe-area handling, 1-tap vertex pickers, and full-screen table viewer.

---

## Feature Overview

### 1. Graph Library (`Mes Graphes`)
- Local **SQLite** library of all your saved graphs.
- Live **search bar** and quick **filter chips** (`Tous`, `Orienté`, `Non orienté`, `Valué`).
- **Duplicate**, **open**, and **delete** saved graphs.
- **Quick tools bar:** `Scanner` (AI camera/gallery import), `Générer` (smart generator), and `Exemples` (5 built-in course graphs).
- **Smart Graph Generator** (`Générer`) to create standard graphs in one tap:
  - Complete graph $K_5$
  - Cycle graph $C_6$
  - Complete bipartite graph $K_{3,3}$
  - Random connected weighted graph (6 vertices)
  - Random weighted DAG (6 vertices — ideal for topological sort & flow networks)
- **5 Built-in Course Examples** (`Exemples`) covering all combinations (*Directed/Undirected × Weighted/Unweighted* + *Max-Flow network*), displayed automatically on an empty library and accessible anytime from the quick bar.

### 2. Interactive Graph Editor (`Éditeur`)
- Powered by **Cytoscape.js** bundled locally inside a WebView (`src/assets/cytoscapeBundle.js`).
- **Toolbar:** `Vue` (pan/zoom/edit weight), `Sommet` (tap canvas to add vertex), `Arête` (tap two vertices to connect), `Suppr` (tap any vertex or edge to delete), `|`, **`Texte`** (pre-filled with current graph code for instant editing), `|`, **`PDF`** (opens the Rapports PDF hub).
- **Pro controls:**
  - **Undo / Redo** history stack (up to 30 states).
  - **Tap an existing edge** in `Vue` mode to edit its weight directly.
  - **Tap the graph title pill** to rename the graph anytime.
  - **Fit to screen** and **Share** any graph as an edge list via the native OS share sheet.
  - **Auto-save drafts** every 5 seconds to SQLite so unsaved work is never lost.

---

## Algorithms & Capabilities

| Module | Algorithms / Features | Highlights |
|---|---|---|
| **Analyse** | Order $\|V\|$, Size $\|E\|$, Degrees (in/out/total, loop = 2), $\Delta(G)$, Simple/Multigraph, Connectivity, Completeness, Neighbors, BFS Path Finder, Cycle/Circuit Detection, Eulerian / Semi-Eulerian, Hamiltonian Path & Cycle, **Topological Sort (Kahn)**, **Strongly Connected Components (Tarjan)** | Strict **0/1 Adjacency Matrix** + separate **Weight Matrix** for weighted graphs; wrapped vertex chips prevent card overflow |
| **Plus Court Chemin** | **Dijkstra**, **Bellman-Ford**, **Floyd–Warshall** | Supports **both directed & undirected** weighted graphs; cumulative textbook iteration table (`Init`, `1`, `2`, …) with full-screen modal; structured relaxation cards (`min{...}`) with Bellman-Ford `Mises à jour / Tous les arcs` filter; negative-cycle detection; collapsible live graph preview; Floyd–Warshall $D^{(k)}$ matrices with tap-to-reconstruct path; shareable text report & 1-tap **PDF** export |
| **Arbre Couvrant (ACM)** | **Kruskal** (Union-Find) & **Prim** (cut growth) | Starts with vertices only (0 edges) and builds the tree **live edge-by-edge** on the canvas; accepted edges appear in Emerald/Cyan while cycle-forming edges preview in dashed Red; full playback controls (`⏮`, `‹`, `Lecture/Pause`, `›`, `⏭`) + quick step pills; handles disconnected graphs (Minimum Spanning Forest) & negative weights; shareable text report & 1-tap **PDF** export |
| **Flot Maximal** | **Edmonds–Karp (BFS)** & **Ford–Fulkerson (DFS)** | Edge-indexed flow tracking (safe for antiparallel edges $u \to v$ and $v \to u$); live **2-mode canvas** switching between **Network (`f/c`)** and **Residual Graph (`G_f`)** with dashed reverse undo arcs; step-by-step augmenting path, bottleneck $\Delta$, flow-update cards, **Flow Conservation** check, **Min-Cut ($S, T$)** verification, shareable text report & 1-tap **PDF** export |
| **Coloration** | **Exact Backtracking Coloring** & **Exam Conflict Scheduling** | Computes exact chromatic number $\chi(G)$ and color classes (stable sets), paints nodes on the whiteboard canvas, and generates conflict-free exam schedules by period |

---

## AI Graph Scanner (BYOK Gemini Vision)

- **Screen:** `ScanGraphScreen.js` + `src/utils/graphVision.js` (using `expo-image-picker` with built-in cropping).
- **BYOK (Bring Your Own Key):** Zero API keys are hardcoded in the repository. Each user pastes their own free **Google AI Studio** key in **Paramètres → Scan d'image (Gemini AI)**, stored only in local SQLite (`app_settings`) with a masked show/hide toggle.
- **Live Editable Review:** After scanning a photo or screenshot, the app displays:
  1. The cropped image preview.
  2. An **editable monospace edge-list box** (`A->B:3`, `A-B:5`) with live syntax validation (`|V|`, `|E|`, `Orienté / Valué` badges).
  3. A **live interactive `GraphCanvas` preview** directly underneath (debounced) so you can visually verify and fix any misread weight/arrow before importing into the Lab.

---

## Academic PDF Reports

- **Hub Screen:** `PdfReportsScreen.js` + `src/utils/pdfReports.js` (using `expo-print` via `Print.printAsync` for 100% reliable native preview & Save-as-PDF on both Android and iOS, including Expo Go).
- **Embedded Vector SVG:** Every generated PDF includes a crisp, offline-rendered SVG diagram of the graph (matching the smart layered/circle layout, with node colors for Coloring reports) plus the edge-list code.
- **6 Report Modes:**
  1. **Rapport Complet (`full`)** — All-in-one report automatically including every module applicable to the graph.
  2. **Analyse & Matrices (`analyze`)**
  3. **Plus Court Chemin (`shortest_path`)** — Dijkstra/Bellman-Ford table + Floyd–Warshall matrix.
  4. **Arbre Couvrant (`mst`)** — Kruskal trace + Prim verification.
  5. **Flot Maximal (`flow`)** — Edmonds–Karp augmenting paths, bottlenecks $\Delta$, & Min-Cut.
  6. **Coloration (`coloring`)** — Colored SVG graph, $\chi(G)$, and stable sets.

---

## Interactive Whiteboard & Design System

- **Smart Automatic Layout (`src/components/GraphCanvas.js`):**
  - **Directed graphs:** Left-to-right layered textbook layout.
  - **Undirected graphs ($\le 10$ vertices):** Evenly spaced Circle layout.
  - **Larger graphs ($> 10$ vertices):** Tuned high-repulsion `cose` layout.
  - **Position preservation:** Keeps existing node coordinates when editing weights/edges on the same graph.
  - **1-tap Layout & Fit pill:** Cycle `Auto → Cercle → Grille → Force` directly on preview canvases.
- **Theme Engine (`src/theme/`):** Modern Precision Lab palette (**Indigo `#4F46E5` / `#6366F1`** + **Cyan `#0891B2` / `#22D3EE`**) with **System / Light / Dark** modes persisted in SQLite and synced to the Cytoscape dot-grid canvas.
- **App Branding:** Custom icon (`assets/icon.png`), adaptive Android icon (`assets/android-icon-foreground.png`), dark slate splash screen (`assets/splash-icon.png`), and web favicon (`assets/favicon.png`).
- **Safe Area Handling:** `SafeAreaProvider` + `useSafeAreaInsets()` ensures the bottom tab bar stays cleanly above Android's 3-button navigation bar and gesture pill.

---

## Architecture & Tech Stack

```text
GraphLab RO (100% Local Expo / React Native App)
├── App.js                        → SafeAreaProvider + SQLiteProvider + migrations + theme hydration
├── Navigation (React Navigation) → Bottom Tabs (Graphes, Paramètres)
│                                   └── GraphesStack (MesGraphes → Éditeur → Scan / PDF / 5 Algorithms)
├── State (Zustand)               → graphStore (with Undo/Redo), shortestPathStore, themeStore
├── Core Graph Engine             → model.js, parser.js, validate.js, examples.js, generator.js
├── Algorithms (Pure JS)          → properties, dijkstra, bellmanFord, floydWarshall,
│                                   kruskal, prim, fordFulkerson, coloring
├── Visualization                 → GraphCanvas (WebView + offline Cytoscape.js bundle)
├── Utilities                     → exporters.js, graphVision.js (BYOK Gemini), pdfReports.js (SVG + PDF)
└── Local Storage (expo-sqlite)   → graphlab.db (saved_graphs, graph_drafts, app_settings)
```

| Layer | Technology |
|---|---|
| Framework | Expo (`~58.1.5`), React Native (`0.88.2`), React (`19.3.0`) |
| Language | JavaScript (ES Modules, 100% functional components & hooks) |
| Navigation | `@react-navigation/native`, `@react-navigation/stack`, `@react-navigation/bottom-tabs` |
| State Management | `zustand` (`^5.1.0`) |
| Local Database | `expo-sqlite` (`~58.0.20`) |
| Visualization | `react-native-webview` + bundled `cytoscape@3.29.2` |
| Media & PDF | `expo-image-picker`, `expo-print`, `expo-sharing`, `expo-font` |
| Icons | `@expo/vector-icons` (`Ionicons`) |
| Testing & Lint | `jest` (`^30.5.2`), `babel-jest`, `eslint` + `eslint-config-expo` |

---

## Canonical Graph Model & Textual Import

Every module uses the same immutable graph contract (`src/graph/model.js`):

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

### Supported Edge-List Syntax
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
| `app_settings` | Local preferences (`theme`: `system`/`light`/`dark`, `language`: `fr`, optional `gemini_api_key`) |

---

## Project Structure

```text
.
├── App.js                              # Root entry point (SafeArea + SQLiteProvider + theme bootstrap)
├── app.json                            # Expo configuration, splash screen & custom icons
├── eas.json                            # EAS Build profiles (preview APK, development, production)
├── assets/                             # Custom GraphLab RO icon, adaptive icon, splash & favicon
├── documentation/                      # Detailed project docs, migration logs & v1.0.0 summary
└── src/
    ├── algorithms/                     # properties, dijkstra, bellmanFord, floydWarshall,
    │                                   # kruskal, prim, fordFulkerson, coloring
    ├── assets/cytoscapeBundle.js       # Offline-bundled Cytoscape.js 3.29.2
    ├── components/
    │   ├── GraphCanvas.js              # Smart-layout whiteboard WebView bridge
    │   └── ui/                         # Primitives.js + VertexPicker.js
    ├── db/                             # migrations.js, graphRepository.js, settingsRepository.js
    ├── graph/                          # model.js, parser.js, validate.js, examples.js, generator.js
    ├── navigation/AppNavigator.js      # Safe-area Bottom Tabs + Graphes Stack
    ├── screens/                        # MyGraphs, Editor, ScanGraph, PdfReports, Analyse,
    │                                   # ShortestPath, Kruskal, FordFulkerson, Coloring, Settings
    ├── store/                          # graphStore (Undo/Redo), shortestPathStore, themeStore
    ├── theme/                          # tokens.js + useTheme.js
    ├── utils/                          # exporters.js, graphVision.js, pdfReports.js
    ├── __mocks__/                      # Jest mocks for expo-sqlite & uuid
    └── __tests__/                      # 15 Jest test suites (135 unit tests)
```

---

## Getting Started

```bash
npm install
npm start          # Starts Metro bundler (scan QR code with Expo Go)
npm test           # Run all 15 Jest test suites
npm run lint       # Run Expo ESLint check
```

---

## Building & Distribution (APK & Expo Go)

### Android Standalone `.apk` (No Android Studio Required)
Configured via `eas.json` (`preview` profile builds a universal installable `.apk` in Expo's cloud):
```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```
- **Permanent download link:** Upload the downloaded `.apk` to **GitHub Releases** (Expo build links expire after 30 days).
- **Updating later:** Running a new `eas build` produces an `.apk` with the same package ID (`com.graphlab.ro`) and keystore, so Android updates the app in place without losing saved SQLite graphs.

### iOS / Cross-Platform via Expo Go (No Terminal Needed)
Publish your JS bundle to Expo's cloud with **EAS Update**:
```bash
npx eas-cli@latest update --branch preview --message "GraphLab RO v1.0.0"
```
*(Select the `preview` environment when prompted, and set the project Privacy to **Public** on expo.dev so friends can open it in Expo Go without signing in.)*

---

## Testing & Quality

- **Unit Tests (`npm test`):** **15 test suites · 135 passing tests** covering graph model, parsers, validators, SQLite repositories, Ch.1 properties (including topological sort & SCCs), Dijkstra, Bellman-Ford, Floyd–Warshall, Kruskal, Prim, Ford–Fulkerson / Edmonds–Karp, exact coloring, exam scheduling, graph generators, exporters, Gemini Vision helper, PDF SVG/HTML generator, and robustness edge cases.
- **Linting (`npm run lint`):** **0 errors, 0 warnings** via `eslint-config-expo`.

---

## Known Limits

- **Hamiltonian Search & Exact Graph Coloring:** Bounded to **12 vertices maximum** (exponential backtracking) to guarantee instant responsiveness on mobile devices.
- **Ford–Fulkerson DFS Guard:** Capped at 500 iterations to prevent non-termination on pathological DFS capacity patterns (default **Edmonds–Karp BFS** is guaranteed polynomial $O(|V||E|^2)$).
- **AI Graph Scanner:** Requires an active internet connection and a user-supplied Gemini API key (free tier from Google AI Studio).
