import { getHistory, saveHistory } from '../db/historyRepository';

function makeHistoryDb() {
  const rows = [];
  return {
    rows,
    runAsync: jest.fn(async (_sql, params) => {
      rows.push({
        id: params[0],
        graph_id: params[1],
        user_id: params[2],
        graph_snapshot_json: params[3],
        type: params[4],
        params_json: params[5],
        result_json: params[6],
        trace_json: params[7],
        created_at: params[8],
      });
    }),
    getAllAsync: jest.fn(async (sql, params = []) => {
      if (sql.includes('WHERE user_id = ?')) {
        return rows.filter((row) => row.user_id === params[0]).slice(0, params[1]);
      }
      return [...rows].slice(0, params[0] ?? rows.length);
    }),
  };
}

test('un résultat et sa trace sont relus depuis SQLite', async () => {
  const db = makeHistoryDb();
  const graph = {
    directed: true,
    weighted: true,
    vertices: ['A', 'B'],
    edges: [{ from: 'A', to: 'B', weight: 3 }],
  };
  const result = { cost: 3, path: ['A', 'B'] };
  const trace = [{ iteration: 1, selected: 'A' }];

  await saveHistory(db, {
    graphId: 'graph-1',
    userId: 'user-a',
    graph,
    type: 'dijkstra',
    params: { source: 'A', destination: 'B' },
    result,
    trace,
  });

  const history = await getHistory(db, 'user-a');
  expect(history).toHaveLength(1);
  expect(history[0].graph).toEqual(graph);
  expect(history[0].result).toEqual(result);
  expect(history[0].trace).toEqual(trace);
  expect(history[0].params).toEqual({ source: 'A', destination: 'B' });
});

test('ne retourne pas les résultats d’un autre utilisateur', async () => {
  const db = makeHistoryDb();
  const graph = {
    directed: false,
    weighted: false,
    vertices: ['A'],
    edges: [],
  };

  await saveHistory(db, {
    graphId: null,
    userId: 'user-a',
    graph,
    type: 'analyze',
    result: { order: 1 },
  });
  await saveHistory(db, {
    graphId: null,
    userId: 'user-b',
    graph,
    type: 'analyze',
    result: { order: 1 },
  });

  expect(await getHistory(db, 'user-a')).toHaveLength(1);
  expect((await getHistory(db, 'user-a'))[0].userId).toBe('user-a');
  expect(await getHistory(db, 'user-b')).toHaveLength(1);
  expect((await getHistory(db, 'user-b'))[0].userId).toBe('user-b');
});

test('refuse d’enregistrer ou lire l’historique sans propriétaire', async () => {
  const db = makeHistoryDb();
  await expect(saveHistory(db, {
    graphId: null,
    graph: { directed: false, weighted: false, vertices: [], edges: [] },
    type: 'analyze',
    result: { order: 0 },
  })).rejects.toThrow('utilisateur');
  await expect(getHistory(db, null)).resolves.toEqual([]);
});
