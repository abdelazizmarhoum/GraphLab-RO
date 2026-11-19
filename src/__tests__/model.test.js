/**
 * __tests__/model.test.js
 * Tests unitaires du modèle de graphe (src/graph/model.js)
 */

import {
  createGraph,
  addVertex,
  removeVertex,
  addEdge,
  removeEdge,
  serializeGraph,
  deserializeGraph,
  isEmpty,
  order,
  size,
} from '../graph/model';

describe('createGraph', () => {
  test('crée un graphe vide non orienté non valué par défaut', () => {
    const g = createGraph();
    expect(g.directed).toBe(false);
    expect(g.weighted).toBe(false);
    expect(g.vertices).toEqual([]);
    expect(g.edges).toEqual([]);
  });

  test('crée un graphe orienté valué', () => {
    const g = createGraph(true, true);
    expect(g.directed).toBe(true);
    expect(g.weighted).toBe(true);
  });
});

describe('addVertex', () => {
  test('ajoute un sommet', () => {
    const g = addVertex(createGraph(), 'A');
    expect(g.vertices).toContain('A');
  });

  test('ignore les doublons', () => {
    let g = createGraph();
    g = addVertex(g, 'A');
    g = addVertex(g, 'A');
    expect(g.vertices.length).toBe(1);
  });

  test('préserve l\'ordre d\'insertion', () => {
    let g = createGraph();
    g = addVertex(g, 'A');
    g = addVertex(g, 'B');
    g = addVertex(g, 'C');
    expect(g.vertices).toEqual(['A', 'B', 'C']);
  });
});

describe('removeVertex', () => {
  test('supprime le sommet et ses arêtes incidentes', () => {
    let g = createGraph();
    g = addVertex(g, 'A');
    g = addVertex(g, 'B');
    g = addVertex(g, 'C');
    g = addEdge(g, 'A', 'B');
    g = addEdge(g, 'B', 'C');
    g = removeVertex(g, 'B');
    expect(g.vertices).not.toContain('B');
    expect(g.edges).toHaveLength(0);
  });

  test('ne modifie pas si le sommet est absent', () => {
    let g = createGraph();
    g = addVertex(g, 'A');
    const g2 = removeVertex(g, 'X');
    expect(g2.vertices).toEqual(['A']);
  });
});

describe('addEdge', () => {
  test('ajoute une arête non valuée', () => {
    let g = createGraph(false, false);
    g = addVertex(g, 'A');
    g = addVertex(g, 'B');
    g = addEdge(g, 'A', 'B');
    expect(g.edges).toHaveLength(1);
    expect(g.edges[0]).toEqual({ from: 'A', to: 'B', weight: null });
  });

  test('ajoute une arête valuée avec poids', () => {
    let g = createGraph(true, true);
    g = addVertex(g, 'A');
    g = addVertex(g, 'B');
    g = addEdge(g, 'A', 'B', 5);
    expect(g.edges[0].weight).toBe(5);
  });

  test('ignore le poids si le graphe n\'est pas valué', () => {
    let g = createGraph(false, false);
    g = addVertex(g, 'A');
    g = addVertex(g, 'B');
    g = addEdge(g, 'A', 'B', 99);
    expect(g.edges[0].weight).toBeNull();
  });

  test('autorise les boucles', () => {
    let g = createGraph();
    g = addVertex(g, 'A');
    g = addEdge(g, 'A', 'A');
    expect(g.edges[0]).toEqual({ from: 'A', to: 'A', weight: null });
  });
});

describe('removeEdge', () => {
  test('supprime la première occurrence correspondante', () => {
    let g = createGraph();
    g = addVertex(g, 'A');
    g = addVertex(g, 'B');
    g = addEdge(g, 'A', 'B');
    g = addEdge(g, 'A', 'B'); // doublon
    g = removeEdge(g, 'A', 'B');
    expect(g.edges).toHaveLength(1);
  });

  test('ne modifie pas si l\'arête est absente', () => {
    let g = createGraph();
    g = addVertex(g, 'A');
    g = addVertex(g, 'B');
    const g2 = removeEdge(g, 'A', 'B');
    expect(g2.edges).toHaveLength(0);
  });
});

describe('sérialisation', () => {
  test('sérialise et désérialise sans perte', () => {
    let g = createGraph(true, true);
    g = addVertex(g, 'E');
    g = addVertex(g, 'B');
    g = addEdge(g, 'E', 'B', 1);
    const json = serializeGraph(g);
    const g2 = deserializeGraph(json);
    expect(g2).toEqual(g);
  });
});

describe('helpers', () => {
  test('isEmpty retourne true sur un graphe vide', () => {
    expect(isEmpty(createGraph())).toBe(true);
  });

  test('isEmpty retourne false si au moins un sommet', () => {
    expect(isEmpty(addVertex(createGraph(), 'A'))).toBe(false);
  });

  test('order retourne le nombre de sommets', () => {
    let g = createGraph();
    g = addVertex(g, 'A');
    g = addVertex(g, 'B');
    expect(order(g)).toBe(2);
  });

  test('size retourne le nombre d\'arêtes', () => {
    let g = createGraph();
    g = addVertex(g, 'A');
    g = addVertex(g, 'B');
    g = addEdge(g, 'A', 'B');
    expect(size(g)).toBe(1);
  });
});
