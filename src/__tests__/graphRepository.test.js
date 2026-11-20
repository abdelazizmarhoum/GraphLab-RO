/**
 * __tests__/graphRepository.test.js
 * Tests unitaires du repository SQLite des graphes (src/db/graphRepository.js)
 */

import {
  getAllGraphs,
  getGraphById,
  createGraph,
  updateGraph,
  deleteGraph,
  saveDraft,
  loadDraft,
  clearDraft,
  markGraphPublishing,
  markGraphPublished,
  markGraphPublicationFailed,
} from '../db/graphRepository';

// ── Mock DB SQLite ────────────────────────────────────────────────────────────
function makeMockDb() {
  const tables = { saved_graphs: [], graph_drafts: [] };

  return {
    _tables: tables,

    runAsync: jest.fn(async (sql, params) => {
      if (sql.includes('publication_status =')) {
        if (sql.includes("'publishing'")) {
          const id = params[1];
          const row = tables.saved_graphs.find((item) => item.id === id);
          if (row) row.publication_status = 'publishing';
        } else if (sql.includes("'publication_failed'")) {
          const id = params[1];
          const row = tables.saved_graphs.find((item) => item.id === id);
          if (row) row.publication_status = 'publication_failed';
        } else if (sql.includes('publication_status =')) {
          const id = params[2];
          const row = tables.saved_graphs.find((item) => item.id === id);
          if (row) {
            row.remote_id = params[0];
            row.publication_status = 'published';
          }
        }
      }
      // INSERT saved_graphs
      if (sql.includes('INSERT INTO saved_graphs')) {
        tables.saved_graphs.push({
          id:            params[0],
          name:          params[1],
          directed:      params[2],
          weighted:      params[3],
          vertices_json: params[4],
          edges_json:    params[5],
          source:        params[6],
          remote_id:     params[7],
          created_at:    params[8],
          updated_at:    params[9],
        });
      }
      // UPDATE saved_graphs
      if (sql.includes('UPDATE saved_graphs')) {
        const id  = params[6];
        const idx = tables.saved_graphs.findIndex((r) => r.id === id);
        if (idx !== -1) {
          tables.saved_graphs[idx] = {
            ...tables.saved_graphs[idx],
            name:          params[0],
            directed:      params[1],
            weighted:      params[2],
            vertices_json: params[3],
            edges_json:    params[4],
            updated_at:    params[5],
          };
        }
      }
      // DELETE saved_graphs
      if (sql.includes('DELETE FROM saved_graphs')) {
        const id = params[0];
        tables.saved_graphs = tables.saved_graphs.filter((r) => r.id !== id);
      }
      // INSERT OR REPLACE graph_drafts
      if (sql.includes('INSERT OR REPLACE INTO graph_drafts')) {
        tables.graph_drafts = [{
          id:            params[0],
          graph_id:      params[1],
          name:          params[2],
          directed:      params[3],
          weighted:      params[4],
          vertices_json: params[5],
          edges_json:    params[6],
          saved_at:      params[7],
        }];
      }
      // DELETE graph_drafts
      if (sql.includes('DELETE FROM graph_drafts')) {
        tables.graph_drafts = [];
      }
    }),

    getAllAsync: jest.fn(async (sql) => {
      if (sql.includes('saved_graphs')) return [...tables.saved_graphs];
      return [];
    }),

    getFirstAsync: jest.fn(async (sql, params) => {
      if (sql.includes('saved_graphs') && params) {
        return tables.saved_graphs.find((r) => r.id === params[0]) ?? null;
      }
      if (sql.includes('graph_drafts')) {
        return tables.graph_drafts[0] ?? null;
      }
      return null;
    }),
  };
}

// ── createGraph ───────────────────────────────────────────────────────────────

describe('createGraph', () => {
  test('insère un graphe et retourne l\'objet avec id', async () => {
    const db = makeMockDb();
    const result = await createGraph(db, {
      name: 'Test',
      directed: true,
      weighted: true,
      vertices: ['A', 'B'],
      edges: [{ from: 'A', to: 'B', weight: 3 }],
    });
    expect(result.id).toBeDefined();
    expect(result.name).toBe('Test');
    expect(result.directed).toBe(true);
    expect(result.vertices).toEqual(['A', 'B']);
  });

  test('stocke les vertices et edges en JSON', async () => {
    const db = makeMockDb();
    await createGraph(db, {
      name: 'G',
      directed: false,
      weighted: false,
      vertices: ['X', 'Y'],
      edges: [],
    });
    const row = db._tables.saved_graphs[0];
    expect(JSON.parse(row.vertices_json)).toEqual(['X', 'Y']);
    expect(JSON.parse(row.edges_json)).toEqual([]);
  });
});

// ── getAllGraphs ──────────────────────────────────────────────────────────────

describe('getAllGraphs', () => {
  test('retourne une liste vide si aucun graphe', async () => {
    const db = makeMockDb();
    const list = await getAllGraphs(db);
    expect(list).toEqual([]);
  });

  test('désérialise correctement les graphes', async () => {
    const db = makeMockDb();
    await createGraph(db, { name: 'G1', directed: false, weighted: false, vertices: ['A'], edges: [] });
    await createGraph(db, { name: 'G2', directed: true,  weighted: true,  vertices: ['B'], edges: [] });
    const list = await getAllGraphs(db);
    expect(list).toHaveLength(2);
    expect(list[0].name).toBe('G1');
    expect(list[1].directed).toBe(true);
  });
});

// ── getGraphById ──────────────────────────────────────────────────────────────

describe('getGraphById', () => {
  test('retourne le bon graphe', async () => {
    const db = makeMockDb();
    const created = await createGraph(db, { name: 'Trouvé', directed: false, weighted: false, vertices: [], edges: [] });
    const found = await getGraphById(db, created.id);
    expect(found.name).toBe('Trouvé');
  });

  test('retourne null si id inexistant', async () => {
    const db = makeMockDb();
    const found = await getGraphById(db, 'inexistant');
    expect(found).toBeNull();
  });
});

// ── updateGraph ───────────────────────────────────────────────────────────────

describe('updateGraph', () => {
  test('met à jour le nom et les données', async () => {
    const db = makeMockDb();
    const created = await createGraph(db, { name: 'Ancien', directed: false, weighted: false, vertices: ['A'], edges: [] });
    await updateGraph(db, created.id, { name: 'Nouveau', directed: true, weighted: false, vertices: ['A', 'B'], edges: [] });
    const row = db._tables.saved_graphs[0];
    expect(row.name).toBe('Nouveau');
    expect(JSON.parse(row.vertices_json)).toEqual(['A', 'B']);
  });
});

// ── deleteGraph ───────────────────────────────────────────────────────────────

describe('deleteGraph', () => {
  test('supprime le graphe de la table', async () => {
    const db = makeMockDb();
    const created = await createGraph(db, { name: 'À supprimer', directed: false, weighted: false, vertices: [], edges: [] });
    await deleteGraph(db, created.id);
    expect(db._tables.saved_graphs).toHaveLength(0);
  });
});

describe('publication state', () => {
  test('track publishing, published and failed states locally', async () => {
    const db = makeMockDb();
    const created = await createGraph(db, {
      name: 'Publication',
      directed: false,
      weighted: false,
      vertices: ['A'],
      edges: [],
    });

    await markGraphPublishing(db, created.id);
    expect(db._tables.saved_graphs[0].publication_status).toBe('publishing');

    await markGraphPublished(db, created.id, 'remote-123');
    expect(db._tables.saved_graphs[0].source).toBe('local');
    expect(db._tables.saved_graphs[0].remote_id).toBe('remote-123');
    expect(db._tables.saved_graphs[0].publication_status).toBe('published');

    await markGraphPublicationFailed(db, created.id);
    expect(db._tables.saved_graphs[0].publication_status).toBe('publication_failed');
  });

  test('identifie une copie publique déjà enregistrée localement', async () => {
    const db = makeMockDb();
    await createGraph(db, {
      name: 'Copie publique',
      directed: false,
      weighted: false,
      vertices: ['A'],
      edges: [],
      source: 'remote',
      remoteId: 'remote-123',
    });

    const localGraphs = await getAllGraphs(db);
    expect(localGraphs.some((graph) => graph.remoteId === 'remote-123')).toBe(true);
  });
});

// ── Brouillons ────────────────────────────────────────────────────────────────

describe('saveDraft / loadDraft / clearDraft', () => {
  test('saveDraft puis loadDraft retourne le brouillon', async () => {
    const db = makeMockDb();
    await saveDraft(db, {
      graphId: null,
      name: 'Draft',
      directed: true,
      weighted: true,
      vertices: ['A'],
      edges: [],
    });
    const draft = await loadDraft(db);
    expect(draft).not.toBeNull();
    expect(draft.name).toBe('Draft');
    expect(draft.directed).toBe(true);
    expect(draft.weighted).toBe(true);
    expect(draft.vertices).toEqual(['A']);
  });

  test('loadDraft retourne null si aucun brouillon', async () => {
    const db = makeMockDb();
    const draft = await loadDraft(db);
    expect(draft).toBeNull();
  });

  test('clearDraft efface le brouillon', async () => {
    const db = makeMockDb();
    await saveDraft(db, { graphId: null, name: 'Draft', vertices: ['A'], edges: [] });
    await clearDraft(db);
    const draft = await loadDraft(db);
    expect(draft).toBeNull();
  });
});
