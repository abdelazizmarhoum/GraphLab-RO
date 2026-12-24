# Ford–Fulkerson / Edmonds–Karp — Analysis & Implementation Plan

> **Status:** Planning & Analysis Only (no code modified yet)  
> **Reference:** [Ford–Fulkerson.txt](../Ford–Fulkerson.txt)  
> **Goal:** Add an interactive, step-by-step **Maximum Flow (Flot Maximal)** module to GraphLab RO with live `f / c` network visualization, residual graph ($G_f$) view, backward-edge explanations, and Max-Flow / Min-Cut verification.

---

## 1. Core Algorithm Design (`src/algorithms/fordFulkerson.js`)

### Input Validation Rules
Before running the algorithm, validate and return explicit French error messages if:
- `!graph.directed` → `"Ford–Fulkerson exige un graphe orienté."`
- `!graph.weighted` → `"Ford–Fulkerson exige un graphe valué (capacités)."`
- Any edge has a missing, non-finite, or **negative** weight (`weight < 0`) → `"Toutes les capacités doivent être des nombres positifs ou nuls."`
- `source` ($s$) or `sink` ($t$) does not exist in `graph.vertices`, or `source === sink`.
- Self-loops (`u === v`) are ignored safely.

### Handling Antiparallel & Parallel Edges Safely
As highlighted in `Ford–Fulkerson.txt`, if a graph contains both $u \to v$ and $v \to u$, keying flow by `(u, v)` can corrupt updates. Instead, store flow **per original edge index** (`edgeIndex = 0 .. E-1`):
- Each original edge $e_i = (u, v, c_i)$ tracks $f_i \in [0, c_i]$, initialized to `0`.
- When building the residual graph $G_f$:
  - **Forward residual arc:** if $c_i - f_i > 0$, add `{ from: u, to: v, residual: c_i - f_i, edgeIndex: i, type: 'forward' }`.
  - **Backward residual arc:** if $f_i > 0$, add `{ from: v, to: u, residual: f_i, edgeIndex: i, type: 'backward' }`.

### Search Strategy: Edmonds–Karp (BFS) + Optional Classic DFS
- **Default: Edmonds–Karp (BFS)** — guarantees polynomial time $O(|V||E|^2)$, always terminates even on large or decimal capacities, and finds the shortest augmenting paths (cleanest for learning).
- **Optional toggle: Ford–Fulkerson (DFS)** — lets students compare BFS vs. DFS and intentionally observe reverse-edge rerouting when an early DFS path is suboptimal.
- Include a safety guard (`MAX_ITERATIONS = 500`) to prevent infinite loops on pathological DFS inputs.

### Step-by-Step Trace Structure
Every iteration produces a plain serializable trace object:
- **Step 0 (`Init`):** All original edges at `0 / c`, `totalFlow = 0`, initial residual arcs.
- **Step $k$ (`Itération k`):**
  - `path`: array of residual arcs chosen from $s$ to $t$, each marked `forward` or `backward`.
  - `bottleneck` ($\Delta$): `min` of residual capacities along `path`, plus formatted formula (`Δ = min{10, 2, 9} = 2`).
  - `updates`: per-arc update objects (`{ edgeIndex, from, to, type, oldFlow, newFlow, capacity, delta }`) showing `+Δ` on forward arcs and `−Δ` on backward arcs.
  - `edgesSnapshot`: state of all original edges `{ from, to, flow, capacity, saturated }` after augmentation.
  - `residualSnapshot`: all active forward & backward residual arcs after augmentation.
  - `totalFlow`: cumulative flow after step $k$.
- **Final Termination + Min-Cut (`minCut`):**
  - Run one final BFS from $s$ in the terminal $G_f$:
    - $S$ = vertices reachable from $s$ in $G_f$.
    - $T = V \setminus S$ = unreachable vertices (contains $t$).
    - `cutEdges` = all original edges $(u, v)$ with $u \in S$ and $v \in T$.
    - `cutCapacity` = $\sum_{(u,v) \in \text{cutEdges}} c(u, v)$ (always equals `maxFlow` by the Max-Flow Min-Cut Theorem).
  - Run an automatic **Flow Conservation Check** ($\sum f_{\text{in}} = \sum f_{\text{out}}$ for every $v \notin \{s, t\}$) to display a verification badge.

---

## 2. Live Whiteboard Canvas Visualization (`src/components/GraphCanvas.js`)

Add a dedicated `SYNC_FLOW_STEP` message (and `syncFlowStep(...)` ref method) that **keeps vertex positions fixed** across all iterations (just like Kruskal!) and supports **two canvas modes**:

### Mode A: Réseau de flot (`f / c`) *(Default)*
- Shows all original directed edges labeled **`flow / capacity`** (e.g., `6 / 10`).
- Color coding:
  - `0 / c` (unused): muted slate
  - `0 < f < c` (active flow): Indigo / Cyan
  - `f === c` (saturated): bold Emerald
  - **Active augmenting path edges on the current step:** bright glowing Cyan (`forward`) or **dashed Amber/Orange** (`backward` undo edge).
- On the final step, optionally highlights the **Min-Cut** edges.

### Mode B: Graphe résiduel (`G_f`)
- Shows the live residual capacities:
  - **Forward residual arcs ($c - f > 0$):** solid Indigo/Slate arrows labeled with remaining capacity.
  - **Backward residual arcs ($f > 0$):** **dashed Amber/Cyan reverse arrows** labeled with undoable flow $f$.
- Lets students *visually see* how reverse edges appear and disappear at every step!

---

## 3. Screen & UX Design (`src/screens/FordFulkersonScreen.js`)

Follow the **Modern Precision Lab** design system (Light & Dark mode):

1. **Configuration Card**
   - Segmented control: **`Edmonds–Karp (BFS)`** | **`Ford–Fulkerson (DFS)`**.
   - **Source ($s$) → Puits ($t$)** inputs (defaulting to first and last vertices).
   - **"Calculer le flot maximal"** button.

2. **Interactive Whiteboard Canvas Card**
   - Top switcher: **`Réseau (f/c)`** | **`Résiduel (G_f)`**.
   - Floating status pill: `Étape k / N · Flot : X`.

3. **Step Playback & Iteration Details Card**
   - Transport bar: **First (`⏮`)** | **Prev (`‹`)** | **Play / Pause** | **Next (`›`)** | **Last (`⏭`)**.
   - Quick step-jump pills (`Init`, `#1`, `#2`, …, `Fin`).
   - **Current Step Breakdown:**
     - **Chemin augmentant** rendered as wrapped vertex chips (`s → a → b → t`), flagging any backward edge with a **`↩ Retour`** badge.
     - **Goulot d'étranglement ($\Delta$)** formula box (`Δ = min{10, 2, 9} = 2`).
     - **Mises à jour du flot** structured mini-cards (one per arc on the path):
       - Forward: `s → a` · `0 + 2 = 2 / 10` (green badge `+2`)
       - Backward: `a → b` · `2 − 2 = 0 / 2` (amber badge `−2 · Retour`)

4. **Final Summary & Min-Cut Verification Card** *(visible at the final step)*
   - **Flot maximal = X** hero badge.
   - **Coupe minimale (Théorème Flot-Max / Coupe-Min):**
     - Ensemble $S$ (atteignable depuis $s$ dans $G_f$) & Ensemble $T$.
     - Arêtes de la coupe minimale + somme des capacités = Flot maximal.
   - **Vérification des invariants:** `✅ Conservation du flot respectée · 0 ≤ f ≤ c`.

---

## 4. Navigation, Editor & Examples Integration

| File | Change |
|---|---|
| `src/navigation/AppNavigator.js` | Add `FordFulkerson` screen (`Flot Maximal`) to `GraphesStack`. |
| `src/screens/EditorScreen.js` | Add a **Flot** button to the bottom algorithm dock (`Analyse`, `Chemin`, `Kruskal`, `Flot`, `Couleur`) — compact 5-item icon+label bar (or horizontal scrollable dock on narrow screens). |
| `src/graph/examples.js` | Add a 5th empty-state example: **"Réseau de flot (Max-Flow)"** (the worked `{s, a, b, t}` network from `Ford–Fulkerson.txt` or a reverse-edge showcase graph) so users can test Ford–Fulkerson in one tap. |

---

## 5. Automated Testing Plan (`src/__tests__/fordFulkerson.test.js`)

1. **Worked example from `Ford–Fulkerson.txt`** (`{s, a, b, t}`): verifies `maxFlow === 13`, `minCut.cutCapacity === 13`, `minCut.S === ['s', 'a', 'b']`, `minCut.T === ['t']`.
2. **Reverse-edge rerouting test** (diamond graph where first path saturates middle edge and a subsequent iteration *must* use the backward edge to achieve true max flow).
3. **Antiparallel edges test** (both `A -> B` and `B -> A` present without overwriting each other).
4. **Unreachable sink test** (`maxFlow === 0`, `trace` has only `Init`).
5. **Invariants check** on every trace step: $0 \le f(e) \le c(e)$ and flow conservation at all non-terminal vertices.
6. **BFS vs. DFS consistency**: both produce the exact same `maxFlow` on standard networks.
7. **Validation guards**: rejects undirected graph, unweighted graph, negative capacity, `source === sink`, and unknown source/sink.

---

## 6. Recommended Execution Order (Once Approved)

1. Implement `src/algorithms/fordFulkerson.js` + `src/__tests__/fordFulkerson.test.js`.
2. Add `SYNC_FLOW_STEP` (`f/c` view + residual `G_f` view) to `src/components/GraphCanvas.js`.
3. Build `src/screens/FordFulkersonScreen.js` with playback controls, bottleneck/update cards, and Min-Cut summary.
4. Wire into `src/navigation/AppNavigator.js`, `src/screens/EditorScreen.js`, and `src/graph/examples.js`.
5. Run `npm test` and `npx expo lint` to confirm 0 errors and 100% passing tests.
