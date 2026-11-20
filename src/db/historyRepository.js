/**
 * SQLite repository for computation_history.
 */

import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';

function rowToHistory(row) {
  return {
    id: row.id,
    graphId: row.graph_id,
    userId: row.user_id ?? null,
    graph: JSON.parse(row.graph_snapshot_json),
    type: row.type,
    params: row.params_json ? JSON.parse(row.params_json) : null,
    result: JSON.parse(row.result_json),
    trace: row.trace_json ? JSON.parse(row.trace_json) : null,
    createdAt: row.created_at,
  };
}

export async function saveHistory(db, {
  graphId = null,
  userId = null,
  graph,
  type,
  params = null,
  result,
  trace = null,
}) {
  if (!userId) {
    throw new Error('Un utilisateur est requis pour enregistrer l’historique.');
  }
  const id = uuidv4();
  const createdAt = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO computation_history
       (id, graph_id, user_id, graph_snapshot_json, type, params_json, result_json, trace_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      graphId,
      userId,
      JSON.stringify(graph),
      type,
      params ? JSON.stringify(params) : null,
      JSON.stringify(result),
      trace ? JSON.stringify(trace) : null,
      createdAt,
    ]
  );
  return { id, graphId, userId, graph, type, params, result, trace, createdAt };
}

export async function getHistory(db, userId = null, limit = 50) {
  if (!userId) return [];
  const rows = await db.getAllAsync(
    'SELECT * FROM computation_history WHERE user_id = ? ORDER BY created_at DESC LIMIT ?',
    [userId, limit]
  );
  return rows.map(rowToHistory);
}

