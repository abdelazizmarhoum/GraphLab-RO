/**
 * __tests__/validate.test.js
 * Tests unitaires du validateur de graphe (src/graph/validate.js)
 */

import {
  validateGraph,
  validateAdjacencyMatrix,
  validateEdgeList,
} from '../graph/validate';

// ── validateGraph ────────────────────────────────────────────────────────────

describe('validateGraph — structure', () => {
  test('accepts a publishable named graph payload', () => {
    const result = validateGraph({
      directed: true,
      weighted: true,
      vertices: ['A', 'B'],
      edges: [{ from: 'A', to: 'B', weight: 4 }],
    });
    expect(result.valid).toBe(true);
  });

  test('rejects a publishable payload with a missing edge weight', () => {
    const result = validateGraph({
      directed: true,
      weighted: true,
      vertices: ['A', 'B'],
      edges: [{ from: 'A', to: 'B', weight: null }],
    });
    expect(result.valid).toBe(false);
  });
  test('accepte un graphe vide valide', () => {
    const result = validateGraph({ directed: false, weighted: false, vertices: [], edges: [] });
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  test('rejette null', () => {
    const result = validateGraph(null);
    expect(result.valid).toBe(false);
  });

  test('rejette directed non booléen', () => {
    const result = validateGraph({ directed: 'oui', weighted: false, vertices: [], edges: [] });
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('directed'))).toBe(true);
  });

  test('rejette vertices manquant', () => {
    const result = validateGraph({ directed: false, weighted: false, edges: [] });
    expect(result.valid).toBe(false);
  });
});

describe('validateGraph — sommets', () => {
  test('rejette les identifiants vides', () => {
    const result = validateGraph({ directed: false, weighted: false, vertices: [''], edges: [] });
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('non vide'))).toBe(true);
  });

  test('rejette les sommets dupliqués', () => {
    const result = validateGraph({ directed: false, weighted: false, vertices: ['A', 'A'], edges: [] });
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('dupliqué'))).toBe(true);
  });
});

describe('validateGraph — arêtes', () => {
  test('rejette une arête référençant un sommet inexistant', () => {
    const result = validateGraph({
      directed: true, weighted: false,
      vertices: ['A'],
      edges: [{ from: 'A', to: 'Z', weight: null }],
    });
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('"Z"'))).toBe(true);
  });

  test('accepte une boucle et l\'ajoute aux avertissements', () => {
    const result = validateGraph({
      directed: false, weighted: false,
      vertices: ['A'],
      edges: [{ from: 'A', to: 'A', weight: null }],
    });
    expect(result.valid).toBe(true);
    expect(result.warnings.some(w => w.includes('boucle'))).toBe(true);
  });

  test('signale les arcs dupliqués dans les avertissements', () => {
    const result = validateGraph({
      directed: true, weighted: false,
      vertices: ['A', 'B'],
      edges: [
        { from: 'A', to: 'B', weight: null },
        { from: 'A', to: 'B', weight: null },
      ],
    });
    expect(result.valid).toBe(true);
    expect(result.warnings.some(w => w.includes('dupliqué'))).toBe(true);
  });

  test('rejette un poids manquant dans un graphe valué', () => {
    const result = validateGraph({
      directed: true, weighted: true,
      vertices: ['A', 'B'],
      edges: [{ from: 'A', to: 'B', weight: null }],
    });
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('poids est manquant'))).toBe(true);
  });

  test('accepte des poids négatifs (Bellman-Ford)', () => {
    const result = validateGraph({
      directed: true, weighted: true,
      vertices: ['A', 'B'],
      edges: [{ from: 'A', to: 'B', weight: -3 }],
    });
    expect(result.valid).toBe(true);
  });
});

describe('validateGraph — symétrie non orienté', () => {
  test('signale un arc symétrique redondant', () => {
    const result = validateGraph({
      directed: false, weighted: false,
      vertices: ['A', 'B'],
      edges: [
        { from: 'A', to: 'B', weight: null },
        { from: 'B', to: 'A', weight: null },
      ],
    });
    expect(result.valid).toBe(true);
    expect(result.warnings.some(w => w.includes('symétrique'))).toBe(true);
  });
});

// ── validateAdjacencyMatrix ───────────────────────────────────────────────────

describe('validateAdjacencyMatrix', () => {
  test('accepte une matrice 3×3 valide non orientée', () => {
    const m = [
      [0, 1, 1],
      [1, 0, 1],
      [1, 1, 0],
    ];
    const result = validateAdjacencyMatrix(m, false);
    expect(result.valid).toBe(true);
  });

  test('rejette une matrice non carrée', () => {
    const m = [[0, 1], [1, 0, 0]];
    const result = validateAdjacencyMatrix(m, false);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('carrée'))).toBe(true);
  });

  test('rejette une matrice non symétrique si non orienté', () => {
    const m = [
      [0, 1],
      [0, 0],
    ];
    const result = validateAdjacencyMatrix(m, false);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('symétrique'))).toBe(true);
  });

  test('accepte une matrice non symétrique si orienté', () => {
    const m = [
      [0, 1],
      [0, 0],
    ];
    const result = validateAdjacencyMatrix(m, true);
    expect(result.valid).toBe(true);
  });

  test('rejette une valeur négative', () => {
    const m = [[0, -1], [-1, 0]];
    const result = validateAdjacencyMatrix(m, false);
    expect(result.valid).toBe(false);
  });
});

// ── validateEdgeList ──────────────────────────────────────────────────────────

describe('validateEdgeList', () => {
  test('accepte les formats valides', () => {
    const lines = ['A-B', 'A->B', 'A-B:4', 'A->B:3.5', '', '# commentaire'];
    const result = validateEdgeList(lines);
    expect(result.valid).toBe(true);
  });

  test('rejette un format invalide', () => {
    const result = validateEdgeList(['AB']);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('format invalide'))).toBe(true);
  });

  test('accepte des poids négatifs dans la liste', () => {
    const result = validateEdgeList(['A->B:-2']);
    expect(result.valid).toBe(true);
  });
});
