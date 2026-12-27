/**
 * algorithms/pertCpm.js
 * Méthode PERT / CPM (Ordonnancement de Projet — Chemin Critique).
 *
 * Calcule pour chaque tâche :
 *   - ES (Début au plus tôt), EF (Fin au plus tôt)
 *   - LS (Début au plus tard), LF (Fin au plus tard)
 *   - totalSlack (Marge totale = LS - ES)
 *   - freeSlack  (Marge libre = min(ES successeurs) - EF)
 *   - Chemin critique (tâches de marge totale nulle)
 *   - Graphe DAG prêt pour l'affichage sur GraphCanvas
 */

export const SAMPLE_PERT_TASKS = [
  { id: 'A', duration: 3, predecessors: [] },
  { id: 'B', duration: 4, predecessors: ['A'] },
  { id: 'C', duration: 2, predecessors: ['A'] },
  { id: 'D', duration: 5, predecessors: ['B'] },
  { id: 'E', duration: 3, predecessors: ['B', 'C'] },
  { id: 'F', duration: 2, predecessors: ['D', 'E'] },
];

export function computePertCpm(rawTasks) {
  if (!Array.isArray(rawTasks) || rawTasks.length === 0) {
    return {
      ok: false,
      error: { code: 'EMPTY_TASKS', message: 'Ajoutez au moins une tâche.' },
    };
  }

  const taskMap = new Map();
  const tasks = [];

  for (let i = 0; i < rawTasks.length; i += 1) {
    const raw = rawTasks[i];
    const id = String(raw.id ?? '').trim();
    const duration = Number(raw.duration);
    const predecessors = (raw.predecessors || [])
      .map((p) => String(p).trim())
      .filter(Boolean);

    if (!id) {
      return { ok: false, error: { code: 'INVALID_ID', message: `Tâche ${i + 1} : identifiant vide.` } };
    }
    if (taskMap.has(id)) {
      return { ok: false, error: { code: 'DUPLICATE_ID', message: `Tâche dupliquée : "${id}".` } };
    }
    if (!Number.isFinite(duration) || duration < 0) {
      return {
        ok: false,
        error: { code: 'INVALID_DURATION', message: `Tâche "${id}" : la durée doit être ≥ 0.` },
      };
    }

    const task = { id, duration, predecessors, successors: [] };
    taskMap.set(id, task);
    tasks.push(task);
  }

  // Validate predecessors and build successor lists
  for (const task of tasks) {
    for (const predId of task.predecessors) {
      if (predId === task.id) {
        return {
          ok: false,
          error: { code: 'SELF_DEPENDENCY', message: `La tâche "${task.id}" ne peut pas dépendre d’elle-même.` },
        };
      }
      if (!taskMap.has(predId)) {
        return {
          ok: false,
          error: {
            code: 'UNKNOWN_PREDECESSOR',
            message: `La tâche "${task.id}" référence un prédécesseur inconnu : "${predId}".`,
          },
        };
      }
      taskMap.get(predId).successors.push(task.id);
    }
  }

  // Topological sort (Kahn) to detect cycles and get execution order
  const inDegree = Object.fromEntries(tasks.map((t) => [t.id, t.predecessors.length]));
  const queue = tasks.filter((t) => inDegree[t.id] === 0).map((t) => t.id);
  const topoOrder = [];

  while (queue.length > 0) {
    const currentId = queue.shift();
    topoOrder.push(currentId);
    for (const succId of taskMap.get(currentId).successors) {
      inDegree[succId] -= 1;
      if (inDegree[succId] === 0) queue.push(succId);
    }
  }

  if (topoOrder.length !== tasks.length) {
    return {
      ok: false,
      error: {
        code: 'CYCLE_DETECTED',
        message: 'Dépendance circulaire détectée entre les tâches (PERT/CPM exige un graphe sans circuit).',
      },
    };
  }

  // Forward pass (ES, EF)
  for (const id of topoOrder) {
    const task = taskMap.get(id);
    task.es = task.predecessors.length === 0
      ? 0
      : Math.max(...task.predecessors.map((p) => taskMap.get(p).ef));
    task.ef = task.es + task.duration;
  }

  const projectDuration = Math.max(...tasks.map((t) => t.ef), 0);

  // Backward pass (LS, LF)
  for (let i = topoOrder.length - 1; i >= 0; i -= 1) {
    const task = taskMap.get(topoOrder[i]);
    task.lf = task.successors.length === 0
      ? projectDuration
      : Math.min(...task.successors.map((s) => taskMap.get(s).ls));
    task.ls = task.lf - task.duration;
    task.totalSlack = task.ls - task.es;
    task.freeSlack = task.successors.length === 0
      ? projectDuration - task.ef
      : Math.min(...task.successors.map((s) => taskMap.get(s).es)) - task.ef;
    task.isCritical = Math.abs(task.totalSlack) < 1e-9;
  }

  // Extract a critical path from start to end
  const criticalTasks = tasks.filter((t) => t.isCritical);
  const criticalPath = [];
  let cursor = topoOrder
    .map((id) => taskMap.get(id))
    .find((t) => t.isCritical && t.es === 0);

  while (cursor) {
    criticalPath.push(cursor.id);
    const nextCritical = cursor.successors
      .map((s) => taskMap.get(s))
      .find((s) => s.isCritical && Math.abs(s.es - cursor.ef) < 1e-9);
    cursor = nextCritical || null;
  }

  // Build DAG graph model for GraphCanvas preview
  const dagVertices = ['Début', ...tasks.map((t) => t.id), 'Fin'];
  const dagEdges = [];
  tasks.forEach((task) => {
    if (task.predecessors.length === 0) {
      dagEdges.push({ from: 'Début', to: task.id, weight: 0 });
    }
    if (task.successors.length === 0) {
      dagEdges.push({ from: task.id, to: 'Fin', weight: task.duration });
    }
    task.successors.forEach((succId) => {
      dagEdges.push({ from: task.id, to: succId, weight: task.duration });
    });
  });

  return {
    ok: true,
    projectDuration,
    topoOrder,
    tasks: tasks.map((t) => ({
      id: t.id,
      duration: t.duration,
      predecessors: t.predecessors,
      es: t.es,
      ef: t.ef,
      ls: t.ls,
      lf: t.lf,
      totalSlack: t.totalSlack,
      freeSlack: t.freeSlack,
      isCritical: t.isCritical,
    })),
    criticalTasks: criticalTasks.map((t) => t.id),
    criticalPath,
    dagGraph: {
      directed: true,
      weighted: true,
      vertices: dagVertices,
      edges: dagEdges,
    },
    criticalHighlightPath: ['Début', ...criticalPath, 'Fin'],
  };
}
