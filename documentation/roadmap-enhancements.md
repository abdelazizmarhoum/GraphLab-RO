# GraphLab RO — Advanced Enhancements & Roadmap

> **Purpose:** Complete catalog of potential fixes, UX upgrades, advanced Operations Research modules, and portfolio-polish improvements for GraphLab RO so you can review and decide which ones to implement.

---

## Priority Overview

| Tier | Focus | Features |
|---|---|---|
| **Tier 1 — Core UX & Technical Polish** | High impact, fast to implement | Offline Cytoscape bundle, Live canvas in ShortestPath, 1-tap Vertex Pickers, Pro Editor (Undo/Redo, edit edge weight, rename, layouts) |
| **Tier 2 — Advanced RO Algorithms** | Major domain depth | PERT / CPM (Critical Path), Prim's MST alongside Kruskal, Floyd–Warshall, Topological Sort & SCCs |
| **Tier 3 — Power-User Productivity** | Daily-use & study tools | Graph Generator ($K_n, C_n, K_{m,n}$, random, DAG), Always-accessible Examples, Export/Share reports, Library Search/Filter/Duplicate |
| **Tier 4 — Repo & Release Polish** | Clean GitHub presentation | Updated `README.md`, cleanup of old scratch files, `package-lock.json` sync |

---

## Tier 1 — High-Impact Fixes & Core UX Upgrades

### 1.1 True 100% Offline Canvas (Bundle Cytoscape.js Locally)
- **Current limitation:** `src/components/GraphCanvas.js` loads Cytoscape.js from `https://cdnjs.cloudflare.com/...`. Without internet access (or in airplane mode on a fresh install), the visual graph canvas is blank even though all algorithms and SQLite work offline.
- **Proposed solution:**
  - Bundle `cytoscape.min.js` directly inside the app (e.g., as an exported JS string or local bundled asset injected into the WebView HTML).
  - Zero external network requests anywhere in the app.
- **Files impacted:** `src/components/GraphCanvas.js`, new `src/assets/cytoscapeBundle.js` (or `cytoscape` npm package).
- **Effort:** Low · **Impact:** Very High.

### 1.2 Live Animated Canvas in `ShortestPathScreen`
- **Current limitation:** `KruskalScreen`, `FordFulkersonScreen`, and `ColoringScreen` all display a live interactive canvas, while `ShortestPathScreen` only renders the table and calculation cards.
- **Proposed solution:**
  - Add a collapsible live `GraphCanvas` above the cumulative iteration table.
  - As you step through Dijkstra or Bellman-Ford (`Init`, `1`, `2`, …), highlight:
    - Fixed vertices in Indigo/Emerald.
    - The currently relaxed edges in Cyan.
    - The final optimal shortest path (`E → B → C → D → S`) on the final step.
- **Files impacted:** `src/screens/ShortestPathScreen.js`, `src/components/GraphCanvas.js`.
- **Effort:** Medium · **Impact:** High.

### 1.3 1-Tap Vertex Pickers (Replace Manual Typing)
- **Current limitation:** Picking Source / Destination / Sink in `ShortestPathScreen`, `FordFulkersonScreen`, and `AnalyseScreen` (path finder) requires typing vertex names on a phone keyboard, which is slow and prone to case/typo errors.
- **Proposed solution:**
  - Create a reusable `VertexPicker` component (`src/components/ui/VertexPicker.js`) showing horizontal tappable vertex pills (`E`, `A`, `B`, `C`, `D`, `S`).
  - Selected Source highlighted in Indigo/Cyan, selected Destination/Sink highlighted in Emerald.
- **Files impacted:** `src/components/ui/VertexPicker.js`, `ShortestPathScreen.js`, `FordFulkersonScreen.js`, `AnalyseScreen.js`.
- **Effort:** Low · **Impact:** High.

### 1.4 Pro Editor Controls (`EditorScreen.js`)
- **Current limitation:** You can add/delete vertices and edges, but you cannot undo mistakes, edit an existing edge's weight without deleting it, rename a graph/vertex, or switch layout algorithms.
- **Proposed solution:**
  - **Undo / Redo:** Maintain `past[]` / `future[]` snapshots in `src/store/graphStore.js` with `Undo` / `Redo` toolbar buttons.
  - **Tap-to-edit edge weight:** In `Vue` mode, tapping an existing edge on a weighted graph opens the weight modal pre-filled with its current weight.
  - **Rename saved graph:** Tap the graph name pill in the editor (or an edit icon) to rename it anytime.
  - **Layout selector:** Choose between `Cose` (force-directed), `Circle`, `Grid`, and `Breadthfirst` (ideal for DAGs and flow networks), plus a **Fit-to-screen** button.
- **Files impacted:** `src/store/graphStore.js`, `src/graph/model.js`, `src/screens/EditorScreen.js`, `src/components/GraphCanvas.js`.
- **Effort:** Medium · **Impact:** Very High.

---

## Tier 2 — Advanced Operations Research Modules

### 2.1 PERT / CPM — Project Scheduling & Critical Path (*Ordonnancement*)
- **Why it matters:** One of the most practical Operations Research chapters — directly used in engineering & project management.
- **How it works:**
  - Input tasks with `id`, `duration`, and `predecessors` (e.g., `A (3j)`, `B (4j) après A`, …).
  - Automatically builds the task DAG (`Début → ... → Fin`) and computes:
    - **Forward pass:** Early Start ($ES$) & Early Finish ($EF$).
    - **Backward pass:** Late Start ($LS$) & Late Finish ($LF$).
    - **Slacks:** Total Slack (*Marge totale* $= LS - ES$) & Free Slack (*Marge libre*).
    - **Critical Path (*Chemin critique*):** Tasks with zero total slack highlighted in Rose/Red on the canvas.
  - Detects dependency cycles cleanly with an explicit error.
- **Files impacted:** `src/algorithms/pertCpm.js`, `src/screens/PertScreen.js`, `src/__tests__/pertCpm.test.js`, `AppNavigator.js`.
- **Effort:** Medium–High · **Impact:** Very High.

### 2.2 Prim's Algorithm Alongside Kruskal
- **Why it matters:** Allows direct side-by-side learning of the two classic MST algorithms on the exact same graph.
- **How it works:**
  - Add a **`Kruskal` | `Prim`** segmented switcher in `KruskalScreen.js` (renamed to **Arbre Couvrant (ACM)**).
  - **Prim** picks a starting vertex and grows the tree one lightest boundary edge at a time, using the exact same live step-by-step canvas animation (`Init`, `⏮`, `‹`, `Lecture`, `›`, `⏭`).
- **Files impacted:** `src/algorithms/prim.js`, `src/screens/KruskalScreen.js`, `src/__tests__/prim.test.js`.
- **Effort:** Medium · **Impact:** High.

### 2.3 Floyd–Warshall (All-Pairs Shortest Paths)
- **Why it matters:** Classic Chapter 2 RO algorithm for computing shortest paths between **every** pair of vertices simultaneously.
- **How it works:**
  - Produces step-by-step distance matrices $D^{(0)}, D^{(1)}, \dots, D^{(n)}$ and predecessor matrices $P^{(k)}$.
  - Highlights cells updated at step $k$ (`D[i][j] = min(D[i][j], D[i][k] + D[k][j])`).
  - Detects negative cycles if any diagonal entry $D[i][i] < 0$.
  - Tap any cell `(i, j)` to reconstruct the optimal path from $i$ to $j$.
- **Files impacted:** `src/algorithms/floydWarshall.js`, `src/screens/ShortestPathScreen.js` (3rd algorithm tab) or dedicated screen, `src/__tests__/floydWarshall.test.js`.
- **Effort:** Medium · **Impact:** High.

### 2.4 Topological Sort & Strongly Connected Components (SCC)
- **Why it matters:** Deepens `AnalyseScreen` for directed graphs.
- **How it works:**
  - **Topological Sort (Kahn's algorithm):** Detects if a directed graph is a **DAG** and displays a valid topological ordering (`A → B → C → D`).
  - **Strongly Connected Components (Tarjan / Kosaraju):** Partitions vertices into strongly connected components (displayed as grouped chips).
- **Files impacted:** `src/algorithms/properties.js`, `src/screens/AnalyseScreen.js`, `src/__tests__/properties.test.js`.
- **Effort:** Low–Medium · **Impact:** Medium–High.

---

## Tier 3 — Power-User Tools & Productivity

### 3.1 Smart Graph Generator & Always-Accessible Examples
- **Graph Generator modal:** Generate standard mathematical graphs in 1 tap:
  - Complete graph $K_n$
  - Cycle graph $C_n$
  - Complete bipartite $K_{m,n}$
  - Random connected weighted graph ($n$ vertices, density, optional negative weights)
  - Random DAG (great for PERT / topological sort / flow networks)
- **Always-accessible Examples:** Add an **"Exemples"** button or drawer in `MyGraphsScreen` so the 5 built-in course examples stay available even after you save your own graphs.
- **Files impacted:** `src/graph/generator.js`, `src/screens/MyGraphsScreen.js`.
- **Effort:** Low–Medium · **Impact:** High.

### 3.2 Export & Share Study Reports
- **Graph Export:** Copy or share any graph via native Share sheet (`Share.share` from React Native — zero extra native packages!) as:
  - Edge list (`A->B:4\nB->C:2`)
  - Canonical JSON
- **Algorithm Report Export:** One-tap **"Partager / Copier le rapport"** button on Dijkstra, Bellman-Ford, Kruskal, and Ford–Fulkerson screens that formats the exact textbook table, formulas, and final result as clean plain text / Markdown ready to paste into notes or homework.
- **Files impacted:** `src/utils/exporters.js`, `EditorScreen.js`, `ShortestPathScreen.js`, `KruskalScreen.js`, `FordFulkersonScreen.js`.
- **Effort:** Low · **Impact:** High.

### 3.3 Graph Library Search, Filters & Duplicate (`MyGraphsScreen.js`)
- **Search bar:** Instant filter by graph name.
- **Filter chips:** `Tous` | `Orienté` | `Non orienté` | `Valué`.
- **Duplicate action:** Clone an existing saved graph (`"Nom (copie)"`) to experiment without overwriting the original.
- **Files impacted:** `src/screens/MyGraphsScreen.js`.
- **Effort:** Low · **Impact:** Medium.

---

## Tier 4 — Repository & Portfolio Polish

### 4.1 Clean Up Documentation & Workspace Files
- Rewrite root `README.md` so it accurately presents **GraphLab RO** as a 100% local offline-first Operations Research mobile lab (removing outdated PostgreSQL/Express/Auth instructions and documenting all 5 modules: Analyse, Dijkstra/Bellman-Ford, Kruskal, Ford–Fulkerson, Coloration).
- Archive or delete temporary scratch files once no longer needed (`changes.txt`, `problems.txt`, `PHASES.txt`, `docx.txt`, `NOMADGUIDE_SPEC.md`, `Ford–Fulkerson.txt`).
- Run `npm install` to sync `package-lock.json` after removing `axios`, `expo-secure-store`, and `graphology`.
- **Effort:** Low · **Impact:** High (for GitHub/portfolio presentation).

---

## Suggested Implementation Bundles

If you want to tackle these in clean, bite-sized phases:
- **Bundle A ("Ultra-Polished Core"):** `1.1 Offline Cytoscape` + `1.2 ShortestPath Live Canvas` + `1.3 1-Tap Vertex Pickers` + `1.4 Pro Editor (Undo/Redo, edit weight, rename, layouts)`.
- **Bundle B ("Complete RO Suite"):** `2.1 PERT/CPM` + `2.2 Prim's MST` + `2.3 Floyd–Warshall` + `2.4 Topological Sort & SCC`.
- **Bundle C ("Power-User & Portfolio Ready"):** `3.1 Graph Generator & Examples` + `3.2 Export/Share Reports` + `3.3 Library Search/Duplicate` + `4.1 README & Repo Cleanup`.
