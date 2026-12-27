/**
 * graph/generator.js
 * Générateur de graphes standards (K_n, C_n, K_{m,n}, aléatoire connexe, DAG).
 */

function vertexLabels(n, prefix = '') {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  return Array.from({ length: n }, (_, i) =>
    !prefix && i < alphabet.length ? alphabet[i] : `${prefix || 'V'}${i + 1}`
  );
}

export function generateCompleteGraph(n = 5, weighted = false) {
  const count = Math.max(2, Math.min(n, 12));
  const vertices = vertexLabels(count);
  const edges = [];
  for (let i = 0; i < count; i += 1) {
    for (let j = i + 1; j < count; j += 1) {
      edges.push({
        from: vertices[i],
        to: vertices[j],
        weight: weighted ? Math.floor(Math.random() * 9) + 1 : null,
      });
    }
  }
  return {
    name: `Complet K${count}`,
    graph: { directed: false, weighted, vertices, edges },
  };
}

export function generateCycleGraph(n = 6, directed = false, weighted = false) {
  const count = Math.max(3, Math.min(n, 12));
  const vertices = vertexLabels(count);
  const edges = [];
  for (let i = 0; i < count; i += 1) {
    edges.push({
      from: vertices[i],
      to: vertices[(i + 1) % count],
      weight: weighted ? Math.floor(Math.random() * 9) + 1 : null,
    });
  }
  return {
    name: `Cycle C${count}`,
    graph: { directed, weighted, vertices, edges },
  };
}

export function generateBipartiteGraph(m = 3, n = 3) {
  const leftCount = Math.max(1, Math.min(m, 6));
  const rightCount = Math.max(1, Math.min(n, 6));
  const left = vertexLabels(leftCount, 'U');
  const right = vertexLabels(rightCount, 'V');
  const vertices = [...left, ...right];
  const edges = [];
  left.forEach((u) => {
    right.forEach((v) => {
      edges.push({ from: u, to: v, weight: null });
    });
  });
  return {
    name: `Biparti K${leftCount},${rightCount}`,
    graph: { directed: false, weighted: false, vertices, edges },
  };
}

export function generateRandomConnectedWeighted(n = 6) {
  const count = Math.max(3, Math.min(n, 12));
  const vertices = vertexLabels(count);
  const edges = [];
  const used = new Set();

  // Arbre couvrant aléatoire pour garantir la connexité
  for (let i = 1; i < count; i += 1) {
    const parent = Math.floor(Math.random() * i);
    const key = `${parent}-${i}`;
    used.add(key);
    edges.push({
      from: vertices[parent],
      to: vertices[i],
      weight: Math.floor(Math.random() * 12) + 1,
    });
  }

  // Arêtes supplémentaires
  const extraCount = Math.floor(count * 0.7);
  for (let attempt = 0; attempt < extraCount * 3 && edges.length < count - 1 + extraCount; attempt += 1) {
    const a = Math.floor(Math.random() * count);
    const b = Math.floor(Math.random() * count);
    if (a === b) continue;
    const min = Math.min(a, b);
    const max = Math.max(a, b);
    const key = `${min}-${max}`;
    if (used.has(key)) continue;
    used.add(key);
    edges.push({
      from: vertices[min],
      to: vertices[max],
      weight: Math.floor(Math.random() * 12) + 1,
    });
  }

  return {
    name: `Aléatoire valué (${count} sommets)`,
    graph: { directed: false, weighted: true, vertices, edges },
  };
}

export function generateRandomDag(n = 6, weighted = true) {
  const count = Math.max(3, Math.min(n, 12));
  const vertices = vertexLabels(count);
  const edges = [];
  const used = new Set();

  // Garantir un chemin principal 0 -> 1 -> ... -> n-1
  for (let i = 0; i < count - 1; i += 1) {
    used.add(`${i}-${i + 1}`);
    edges.push({
      from: vertices[i],
      to: vertices[i + 1],
      weight: weighted ? Math.floor(Math.random() * 9) + 1 : null,
    });
  }

  // Arcs avant supplémentaires (i < j => acyclique garanti)
  for (let i = 0; i < count; i += 1) {
    for (let j = i + 2; j < count; j += 1) {
      if (Math.random() < 0.35 && !used.has(`${i}-${j}`)) {
        used.add(`${i}-${j}`);
        edges.push({
          from: vertices[i],
          to: vertices[j],
          weight: weighted ? Math.floor(Math.random() * 9) + 1 : null,
        });
      }
    }
  }

  return {
    name: `DAG (${count} sommets)`,
    graph: { directed: true, weighted, vertices, edges },
  };
}
