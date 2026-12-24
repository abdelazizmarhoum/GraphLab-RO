/**
 * graph/examples.js
 * Exemples intégrés couvrant les 4 combinaisons (Orienté / Non orienté × Valué / Non valué).
 * Affichés sur l'écran Mes Graphes uniquement lorsque l'utilisateur n'a pas encore de graphes sauvegardés.
 */

export const GRAPH_EXAMPLES = [
  {
    id: 'example-directed-weighted',
    name: 'Réseau optimal (Dijkstra)',
    description: 'Graphe orienté valué — idéal pour tester Dijkstra et Bellman-Ford.',
    icon: 'navigate-outline',
    graph: {
      directed: true,
      weighted: true,
      vertices: ['E', 'A', 'B', 'C', 'D', 'S'],
      edges: [
        { from: 'E', to: 'A', weight: 3 },
        { from: 'E', to: 'B', weight: 1 },
        { from: 'B', to: 'A', weight: 1 },
        { from: 'B', to: 'C', weight: 3 },
        { from: 'B', to: 'D', weight: 5 },
        { from: 'A', to: 'C', weight: 3 },
        { from: 'C', to: 'D', weight: 1 },
        { from: 'C', to: 'S', weight: 3 },
        { from: 'D', to: 'S', weight: 1 },
      ],
    },
  },
  {
    id: 'example-directed-unweighted',
    name: 'Circuit de tâches',
    description: 'Graphe orienté non valué — degrés entrants/sortants, circuits et matrice asymétrique.',
    icon: 'arrow-forward-circle-outline',
    graph: {
      directed: true,
      weighted: false,
      vertices: ['A', 'B', 'C', 'D', 'E'],
      edges: [
        { from: 'A', to: 'B', weight: null },
        { from: 'A', to: 'C', weight: null },
        { from: 'B', to: 'D', weight: null },
        { from: 'C', to: 'D', weight: null },
        { from: 'D', to: 'E', weight: null },
        { from: 'E', to: 'B', weight: null },
      ],
    },
  },
  {
    id: 'example-undirected-weighted',
    name: 'Réseau de villes',
    description: 'Graphe non orienté valué — plus court chemin non orienté et matrice des poids.',
    icon: 'git-network-outline',
    graph: {
      directed: false,
      weighted: true,
      vertices: ['A', 'B', 'C', 'D', 'E'],
      edges: [
        { from: 'A', to: 'B', weight: 4 },
        { from: 'A', to: 'C', weight: 2 },
        { from: 'B', to: 'C', weight: 1 },
        { from: 'B', to: 'D', weight: 5 },
        { from: 'C', to: 'D', weight: 8 },
        { from: 'C', to: 'E', weight: 10 },
        { from: 'D', to: 'E', weight: 2 },
      ],
    },
  },
  {
    id: 'example-undirected-unweighted',
    name: 'Conflits d’examens',
    description: 'Graphe non orienté non valué — coloration exacte (χ = 3) et propriétés Ch.1.',
    icon: 'color-palette-outline',
    graph: {
      directed: false,
      weighted: false,
      vertices: ['M1', 'M2', 'M3', 'M4', 'M5', 'M6'],
      edges: [
        { from: 'M1', to: 'M2', weight: null },
        { from: 'M1', to: 'M3', weight: null },
        { from: 'M2', to: 'M3', weight: null },
        { from: 'M2', to: 'M4', weight: null },
        { from: 'M3', to: 'M5', weight: null },
        { from: 'M4', to: 'M5', weight: null },
        { from: 'M4', to: 'M6', weight: null },
        { from: 'M5', to: 'M6', weight: null },
      ],
    },
  },
  {
    id: 'example-max-flow',
    name: 'Réseau de flot (Ford–Fulkerson)',
    description: 'Graphe orienté valué — flot maximal = 13 et coupe minimale.',
    icon: 'water-outline',
    graph: {
      directed: true,
      weighted: true,
      vertices: ['s', 'a', 'b', 't'],
      edges: [
        { from: 's', to: 'a', weight: 10 },
        { from: 's', to: 'b', weight: 10 },
        { from: 'a', to: 'b', weight: 2 },
        { from: 'a', to: 't', weight: 4 },
        { from: 'b', to: 't', weight: 9 },
      ],
    },
  },
];
