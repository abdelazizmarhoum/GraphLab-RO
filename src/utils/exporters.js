/**
 * utils/exporters.js
 * Formatters for exporting graphs & algorithm study reports as plain text / Markdown.
 */

export function graphToEdgeList(graph) {
  const sep = graph.directed ? '->' : '-';
  if (graph.edges.length === 0) {
    return `# Sommets : ${graph.vertices.join(', ')}`;
  }
  return graph.edges
    .map((e) => {
      const weightSuffix =
        graph.weighted && e.weight !== null && e.weight !== undefined
          ? `:${e.weight}`
          : '';
      return `${e.from}${sep}${e.to}${weightSuffix}`;
    })
    .join('\n');
}

export function graphToJson(graph, name = 'Graphe') {
  return JSON.stringify({ name, ...graph }, null, 2);
}

export function formatShortestPathReport(result, graphName = 'Graphe') {
  if (!result?.ok) return '';
  const algo = result.algorithm === 'dijkstra' ? 'DIJKSTRA' : 'BELLMAN-FORD';
  const lines = [
    `=== ${algo} — ${graphName} ===`,
    `Source : ${result.source}  |  Destination : ${result.destination}`,
    '',
  ];

  if (result.negativeCycle?.detected) {
    lines.push(`⚠ Circuit négatif détecté : ${result.negativeCycle.vertices.join(' → ')}`);
    lines.push(result.negativeCycle.reason || '');
  } else {
    lines.push(`Plus court chemin : ${result.path.length ? result.path.join(' → ') : 'Aucun'}`);
    lines.push(`Coût total        : ${result.cost === null ? '∞' : result.cost}`);
    if (result.sum) {
      lines.push(`Somme             : ${result.sum.formula} = ${result.sum.values.join(' + ')} = ${result.sum.total}`);
    }
  }

  lines.push('', '--- Itérations ---');
  (result.trace || []).forEach((step) => {
    const label = step.label || String(step.iteration);
    const fixed = step.selected ? ` | Fixé : ${step.selected}(${step.selectedCost})` : '';
    const dists = Object.entries(step.d || {})
      .map(([v, d]) => `d(${v})=${d === null ? '∞' : d}`)
      .join(', ');
    lines.push(`[${label}] ${dists}${fixed}`);
  });

  return lines.join('\n');
}

export function formatMstReport(result, graphName = 'Graphe') {
  if (!result?.ok) return '';
  const algo = result.algorithm === 'prim' ? 'PRIM' : 'KRUSKAL';
  const lines = [
    `=== ARBRE COUVRANT MINIMAL (${algo}) — ${graphName} ===`,
    `Poids total : ${result.totalWeight}`,
    `Statut      : ${result.isConnected ? 'Arbre couvrant' : `Forêt (${result.componentsCount} composantes)`}`,
    '',
    'Arêtes retenues :',
    ...(result.mstEdges || []).map((e) => `  • ${e.from} — ${e.to} (poids ${e.weight})`),
  ];
  if (result.sum) {
    lines.push('', `Somme : ${result.sum.formula} = ${result.sum.values.join(' + ')} = ${result.sum.total}`);
  }
  return lines.join('\n');
}

export function formatFlowReport(result, graphName = 'Graphe') {
  if (!result?.ok) return '';
  const method = result.method === 'dfs' ? 'Ford–Fulkerson (DFS)' : 'Edmonds–Karp (BFS)';
  const lines = [
    `=== FLOT MAXIMAL (${method}) — ${graphName} ===`,
    `Source : ${result.source}  |  Puits : ${result.sink}`,
    `Flot maximal : ${result.maxFlow}`,
    '',
    'Chemins augmentants :',
    ...(result.trace || [])
      .filter((s) => s.iteration > 0)
      .map((s) => `  #${s.iteration}: ${s.pathVertices.join(' → ')} | ${s.bottleneckFormula}`),
    '',
    `Coupe minimale : S = { ${result.minCut.S.join(', ')} } | T = { ${result.minCut.T.join(', ')} }`,
    `Capacité coupe : ${result.minCut.cutCapacity}`,
  ];
  return lines.join('\n');
}

export function formatPertReport(result) {
  if (!result?.ok) return '';
  const lines = [
    '=== PERT / CPM — ORDONNANCEMENT ===',
    `Durée minimale du projet : ${result.projectDuration}`,
    `Chemin critique          : ${result.criticalPath.join(' → ')}`,
    '',
    'Tâches (Durée | ES / EF | LS / LF | Marge totale) :',
    ...result.tasks.map(
      (t) =>
        `  • ${t.id} (d=${t.duration}) : ES=${t.es}, EF=${t.ef} | LS=${t.ls}, LF=${t.lf} | MT=${t.totalSlack}${t.isCritical ? ' [CRITIQUE]' : ''}`
    ),
  ];
  return lines.join('\n');
}
