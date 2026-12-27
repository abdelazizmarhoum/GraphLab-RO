# GraphLab RO

Application mobile **100% locale et hors ligne** (Expo / React Native + SQLite) dédiée à la **Recherche Opérationnelle** : théorie des graphes, plus courts chemins, arbres couvrants minimaux, flot maximal, ordonnancement PERT/CPM et coloration.

Créé par **Marhoum Abdelaziz** — [github.com/abdelazizmarhoum](https://github.com/abdelazizmarhoum)

## Fonctionnalités principales

- **Éditeur interactif hors ligne (Cytoscape embarqué)** :
  - Tableau blanc avec thème **Clair / Sombre / Système**, Undo / Redo, édition directe du poids d'une arête au clic, renommage, ajustement (`Fit`), 4 dispositions (`Force`, `Cercle`, `Grille`, `Hiérarchique DAG`), import de liste d'arêtes et partage.
  - Bibliothèque locale **SQLite** avec recherche, filtres, duplication, générateur de graphes ($K_n, C_n, K_{m,n}$, aléatoire valué, DAG) et 5 exemples intégrés.
- **Analyse structurelle & Matrices** :
  - Ordre, taille, degrés, $\Delta(G)$, simple/multigraphe, connexité, complétude, cycles/circuits, eulérien/semi-eulérien, hamiltonien (≤ 12 sommets), **tri topologique (DAG)**, **composantes fortement connexes (Tarjan)**, matrice d'adjacence 0/1 et matrice des poids.
- **Plus Court Chemin (Dijkstra, Bellman-Ford & Floyd–Warshall)** :
  - Support des graphes orientés et non orientés, tableau cumulatif au format du cours, vue plein écran, cartes de relaxation détaillées, détection de circuits négatifs, visualisation en direct sur le graphe, matrices $D^{(k)}$ (Floyd–Warshall) et partage du rapport.
- **Arbre Couvrant de Poids Minimal (Kruskal & Prim)** :
  - Construction animée pas à pas (départ avec sommets seuls, ajout des arêtes acceptées et aperçu rouge pointillé des cycles rejetés), contrôles de lecture complets et partage du rapport.
- **Flot Maximal & Coupe Minimale (Ford–Fulkerson / Edmonds–Karp)** :
  - Stratégie **BFS (Edmonds–Karp)** ou **DFS**, bascule en direct entre **Réseau ($f/c$)** et **Graphe résiduel ($G_f$)** avec arcs de retour pointillés, goulot $\Delta$, vérification de la conservation du flot et théorème Flot-Max / Coupe-Min.
- **PERT / CPM (Ordonnancement & Chemin Critique)** :
  - Calcul des dates $ES, EF, LS, LF$, marges totale et libre, visualisation du DAG et surlignage du chemin critique.
- **Coloration & Planification d'examens** :
  - Coloration exacte par backtracking (≤ 12 sommets), nombre chromatique $\chi(G)$ et génération de planning sans conflits.

## Démarrage rapide

```bash
npm install
npm start          # démarre Expo (QR code pour Expo Go)
npm test           # lance la suite de tests unitaires Jest
npm run lint       # vérifie la qualité avec Expo Lint
```

## Architecture

```text
├── App.js                        # Point d'entrée + SQLiteProvider + thème
├── src/
│   ├── algorithms/               # properties, dijkstra, bellmanFord, floydWarshall,
│   │                             # kruskal, prim, fordFulkerson, pertCpm, coloring
│   ├── assets/cytoscapeBundle.js # Cytoscape.js embarqué hors ligne
│   ├── components/               # GraphCanvas + UI Primitives + VertexPicker
│   ├── db/                       # migrations, graphRepository, settingsRepository (SQLite)
│   ├── graph/                    # model, parser, validate, examples, generator
│   ├── navigation/               # AppNavigator (Bottom Tabs + Stack)
│   ├── screens/                  # MyGraphs, Editor, Analyse, ShortestPath,
│   │                             # Kruskal/Prim, FordFulkerson, Pert, Coloring, Settings
│   ├── store/                    # Zustand (graphStore, shortestPathStore, themeStore)
│   ├── theme/                    # Design system Modern Precision Lab (Light & Dark)
│   └── utils/exporters.js        # Export liste d'arêtes & rapports d'étude
```
