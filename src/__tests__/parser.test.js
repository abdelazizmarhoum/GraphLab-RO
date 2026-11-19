/**
 * __tests__/parser.test.js
 * Tests unitaires des parseurs (src/graph/parser.js)
 */

import { parseEdgeList, parseAdjacencyMatrix } from '../graph/parser';

// ── parseEdgeList ─────────────────────────────────────────────────────────────

describe('parseEdgeList — formats de base', () => {
  test('parse des arêtes non orientées non valuées', () => {
    const r = parseEdgeList('A-B\nB-C\nA-C');
    expect(r.success).toBe(true);
    expect(r.graph.directed).toBe(false);
    expect(r.graph.weighted).toBe(false);
    expect(r.graph.vertices).toEqual(expect.arrayContaining(['A', 'B', 'C']));
    expect(r.graph.edges).toHaveLength(3);
  });

  test('parse des arcs orientés non valués', () => {
    const r = parseEdgeList('A->B\nB->C');
    expect(r.success).toBe(true);
    expect(r.graph.directed).toBe(true);
    expect(r.graph.weighted).toBe(false);
  });

  test('parse des arêtes valuées', () => {
    const r = parseEdgeList('A-B:4\nB-C:2\nA-C:7');
    expect(r.success).toBe(true);
    expect(r.graph.weighted).toBe(true);
    expect(r.graph.edges[0]).toEqual({ from: 'A', to: 'B', weight: 4 });
  });

  test('parse des arcs orientés valués avec poids négatif (Bellman-Ford)', () => {
    const r = parseEdgeList('A->B:3\nB->C:-2\nA->C:5');
    expect(r.success).toBe(true);
    expect(r.graph.directed).toBe(true);
    expect(r.graph.weighted).toBe(true);
    const bc = r.graph.edges.find((e) => e.from === 'B' && e.to === 'C');
    expect(bc.weight).toBe(-2);
  });

  test('ignore les lignes vides et les commentaires', () => {
    const r = parseEdgeList('# commentaire\n\nA->B:1\n\nB->C:2');
    expect(r.success).toBe(true);
    expect(r.graph.edges).toHaveLength(2);
  });

  test('construit la liste de sommets sans doublons', () => {
    const r = parseEdgeList('A->B\nB->C\nA->C');
    expect(r.graph.vertices).toHaveLength(3);
    expect(new Set(r.graph.vertices).size).toBe(3);
  });
});

describe('parseEdgeList — cas d\'erreur', () => {
  test('rejette une ligne au format invalide', () => {
    const r = parseEdgeList('AB');
    expect(r.success).toBe(false);
    expect(r.errors.length).toBeGreaterThan(0);
  });

  test('rejette un mélange orienté / non orienté', () => {
    const r = parseEdgeList('A->B\nB-C');
    expect(r.success).toBe(false);
    expect(r.errors.some((e) => e.includes('mélange'))).toBe(true);
  });

  test('retourne une erreur si aucune arête valide', () => {
    const r = parseEdgeList('# juste un commentaire\n');
    expect(r.success).toBe(false);
  });
});

// ── Cas de test du cours — Ch.2 graphe Dijkstra E→S (T06) ────────────────────
describe('parseEdgeList — graphe de référence Dijkstra (Ch.2)', () => {
  const input = [
    'E->B:1',
    'E->C:5',
    'B->A:2',
    'B->C:2',
    'A->C:1',
    'A->D:4',
    'C->D:2',
    'D->S:1',
    'C->S:3',
  ].join('\n');

  test('parse correctement le graphe E→S', () => {
    const r = parseEdgeList(input);
    expect(r.success).toBe(true);
    expect(r.graph.directed).toBe(true);
    expect(r.graph.weighted).toBe(true);
    expect(r.graph.vertices).toEqual(expect.arrayContaining(['E', 'B', 'A', 'C', 'D', 'S']));
    expect(r.graph.edges).toHaveLength(9);
  });

  test('le poids E->B est 1', () => {
    const r = parseEdgeList(input);
    const eb = r.graph.edges.find((e) => e.from === 'E' && e.to === 'B');
    expect(eb.weight).toBe(1);
  });
});

// ── parseAdjacencyMatrix ──────────────────────────────────────────────────────

describe('parseAdjacencyMatrix — graphe non orienté sans en-têtes', () => {
  const text = '0 1 1\n1 0 1\n1 1 0';

  test('parse une matrice 3×3 symétrique', () => {
    const r = parseAdjacencyMatrix(text, false, false);
    expect(r.success).toBe(true);
    expect(r.graph.vertices).toHaveLength(3);
    expect(r.graph.directed).toBe(false);
    expect(r.graph.weighted).toBe(false);
  });

  test('auto-nomme les sommets 1, 2, 3', () => {
    const r = parseAdjacencyMatrix(text, false, false);
    expect(r.graph.vertices).toEqual(['1', '2', '3']);
  });

  test('génère 3 arêtes (pas de doublons A-B + B-A)', () => {
    const r = parseAdjacencyMatrix(text, false, false);
    expect(r.graph.edges).toHaveLength(3);
  });
});

describe('parseAdjacencyMatrix — graphe non orienté avec en-têtes', () => {
  // Exercice 1 Ch.1 p.57 (5 sommets)
  const text = [
    'A B C D E',
    '0 1 1 0 0',
    '1 0 1 1 0',
    '1 1 0 1 0',
    '0 1 1 0 1',
    '0 0 0 1 0',
  ].join('\n');

  test('parse avec en-têtes de sommets', () => {
    const r = parseAdjacencyMatrix(text, false, false);
    expect(r.success).toBe(true);
    expect(r.graph.vertices).toEqual(['A', 'B', 'C', 'D', 'E']);
  });

  test('contient le bon nombre d\'arêtes (sans doublons)', () => {
    const r = parseAdjacencyMatrix(text, false, false);
    // A-B, A-C, B-C, B-D, C-D, D-E = 6 arêtes
    expect(r.graph.edges).toHaveLength(6);
  });
});

describe('parseAdjacencyMatrix — graphe orienté valué', () => {
  const text = [
    'A B C',
    '0 3 0',
    '0 0 2',
    '1 0 0',
  ].join('\n');

  test('parse une matrice orientée valuée', () => {
    const r = parseAdjacencyMatrix(text, true, true);
    expect(r.success).toBe(true);
    expect(r.graph.directed).toBe(true);
    expect(r.graph.weighted).toBe(true);
  });

  test('le poids A->B est 3', () => {
    const r = parseAdjacencyMatrix(text, true, true);
    const ab = r.graph.edges.find((e) => e.from === 'A' && e.to === 'B');
    expect(ab.weight).toBe(3);
  });
});

describe('parseAdjacencyMatrix — cas d\'erreur', () => {
  test('rejette une matrice non carrée', () => {
    const r = parseAdjacencyMatrix('0 1\n1 0 0', false, false);
    expect(r.success).toBe(false);
  });

  test('rejette une matrice non symétrique si non orienté', () => {
    const r = parseAdjacencyMatrix('0 1\n0 0', false, false);
    expect(r.success).toBe(false);
    expect(r.errors.some((e) => e.includes('symétrique'))).toBe(true);
  });

  test('accepte une matrice non symétrique si orienté', () => {
    const r = parseAdjacencyMatrix('0 1\n0 0', true, false);
    expect(r.success).toBe(true);
  });

  test('rejette une valeur non numérique', () => {
    const r = parseAdjacencyMatrix('0 x\nx 0', false, false);
    expect(r.success).toBe(false);
  });

  test('retourne une erreur sur matrice vide', () => {
    const r = parseAdjacencyMatrix('', false, false);
    expect(r.success).toBe(false);
  });
});
