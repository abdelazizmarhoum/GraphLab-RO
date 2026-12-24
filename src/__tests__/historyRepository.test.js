import { clearHistory, getHistory, saveHistory } from '../db/historyRepository';

function makeHistoryDb() {
  let rows = [];
  return {
    get rows() { return rows; },
    runAsync: jest.fn(async (sql, params = []) => {
      if (sql.includes('DELETE FROM computation_history')) {
        rows = [];
        return;
      }
      rows.push({
        id: params[0],
        graph_id: params[1],
        graph_snapshot_json: params[2],
        type: params[3],
        params_json: params[4],
        result_json: params[5],
        trace_json: params[6],
        created_at: params[7],
      });
    }),
    getAllAsync: jest.fn(async (_sql, params = []) => {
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
    graph,
    type: 'dijkstra',
    params: { source: 'A', destination: 'B' },
    result,
    trace,
  });

  const history = await getHistory(db);
  expect(history).toHaveLength(1);
  expect(history[0].graph).toEqual(graph);
  expect(history[0].result).toEqual(result);
  expect(history[0].trace).toEqual(trace);
  expect(history[0].params).toEqual({ source: 'A', destination: 'B' });
});

test('clearHistory vide tout l’historique local', async () => {
  const db = makeHistoryDb();
  await saveHistory(db, {
    graphId: null,
    graph: { directed: false, weighted: false, vertices: ['A'], edges: [] },
    type: 'analyze',
    result: { order: 1 },
  });

  expect(await getHistory(db)).toHaveLength(1);
  await clearHistory(db);
  expect(await getHistory(db)).toEqual([]);
});
