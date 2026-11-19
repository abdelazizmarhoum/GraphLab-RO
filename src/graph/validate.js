/**
 * graph/validate.js
 * Validation du format canonique d'un graphe.
 *
 * Chaque fonction retourne un objet :
 *   { valid: boolean, errors: string[] }
 *
 * Les erreurs sont en français pour correspondre à l'interface utilisateur.
 */

/**
 * Valide un objet GraphModel complet.
 * Couvre :
 *   - structure des champs obligatoires
 *   - cohérence des arêtes (sommets existants)
 *   - arcs dupliqués (avertissement)
 *   - boucles (autorisées mais signalées)
 *   - symétrie si non orienté
 *   - poids manquants si valué
 *
 * @param {GraphModel} graph
 * @returns {{ valid: boolean, errors: string[], warnings: string[] }}
 */
export function validateGraph(graph) {
  const errors = [];
  const warnings = [];

  // ── 1. Champs obligatoires ───────────────────────────────────────────────
  if (graph === null || typeof graph !== 'object') {
    return { valid: false, errors: ['Le graphe doit être un objet.'], warnings: [] };
  }

  if (typeof graph.directed !== 'boolean') {
    errors.push('Le champ "directed" doit être un booléen.');
  }
  if (typeof graph.weighted !== 'boolean') {
    errors.push('Le champ "weighted" doit être un booléen.');
  }
  if (!Array.isArray(graph.vertices)) {
    errors.push('Le champ "vertices" doit être un tableau.');
  }
  if (!Array.isArray(graph.edges)) {
    errors.push('Le champ "edges" doit être un tableau.');
  }

  if (errors.length > 0) {
    return { valid: false, errors, warnings };
  }

  // ── 2. Validité des identifiants de sommets ──────────────────────────────
  const vertexSet = new Set();
  graph.vertices.forEach((v, i) => {
    if (typeof v !== 'string' || v.trim() === '') {
      errors.push(`Sommet à l'index ${i} : l'identifiant doit être une chaîne non vide.`);
    } else if (vertexSet.has(v)) {
      errors.push(`Sommet dupliqué : "${v}".`);
    } else {
      vertexSet.add(v);
    }
  });

  // ── 3. Validité des arêtes ───────────────────────────────────────────────
  const edgeKeys = new Map(); // "from|to" → count

  graph.edges.forEach((e, i) => {
    if (typeof e !== 'object' || e === null) {
      errors.push(`Arête à l'index ${i} : doit être un objet.`);
      return;
    }

    // Sommets référencés doivent exister
    if (!vertexSet.has(e.from)) {
      errors.push(`Arête [${i}] : le sommet source "${e.from}" n'existe pas dans le graphe.`);
    }
    if (!vertexSet.has(e.to)) {
      errors.push(`Arête [${i}] : le sommet destination "${e.to}" n'existe pas dans le graphe.`);
    }

    // Boucles : autorisées, signalées
    if (e.from === e.to) {
      warnings.push(`Arête [${i}] : boucle sur le sommet "${e.from}" (multigraphe).`);
    }

    // Arcs dupliqués : signalés
    const key = `${e.from}|${e.to}`;
    edgeKeys.set(key, (edgeKeys.get(key) ?? 0) + 1);

    // Poids
    if (graph.weighted) {
      if (e.weight === null || e.weight === undefined) {
        errors.push(`Arête [${i}] (${e.from}→${e.to}) : le poids est manquant (graphe valué).`);
      } else if (typeof e.weight !== 'number' || !isFinite(e.weight)) {
        errors.push(`Arête [${i}] (${e.from}→${e.to}) : le poids doit être un nombre fini.`);
      }
    }
  });

  // Signaler les arcs dupliqués
  edgeKeys.forEach((count, key) => {
    if (count > 1) {
      const [from, to] = key.split('|');
      warnings.push(`Arc dupliqué : ${count} arcs de "${from}" vers "${to}" (multigraphe).`);
    }
  });

  // ── 4. Symétrie si non orienté ───────────────────────────────────────────
  if (!graph.directed) {
    graph.edges.forEach((e, i) => {
      const reverse = graph.edges.find(
        (r) => r.from === e.to && r.to === e.from
      );
      if (reverse) {
        // On ne signale qu'une seule fois par paire (i < j)
        const j = graph.edges.indexOf(reverse);
        if (i < j) {
          warnings.push(
            `Arête non orientée : l'arc "${e.from}→${e.to}" et son symétrique "${e.to}→${e.from}" ` +
            `sont tous les deux présents. Utilisez une seule arête par paire.`
          );
        }
      }
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Valide une matrice d'adjacence brute (tableau de tableaux de nombres).
 *
 * @param {number[][]} matrix
 * @param {boolean} directed  — si false, vérifie la symétrie
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateAdjacencyMatrix(matrix, directed = false) {
  const errors = [];

  if (!Array.isArray(matrix) || matrix.length === 0) {
    return { valid: false, errors: ['La matrice doit être un tableau non vide.'] };
  }

  const n = matrix.length;

  matrix.forEach((row, i) => {
    if (!Array.isArray(row)) {
      errors.push(`Ligne ${i} : doit être un tableau.`);
      return;
    }
    if (row.length !== n) {
      errors.push(`Ligne ${i} : ${row.length} colonnes trouvées, ${n} attendues (matrice carrée).`);
      return;
    }
    row.forEach((val, j) => {
      if (typeof val !== 'number' || !isFinite(val) || val < 0) {
        errors.push(`Cellule (${i},${j}) : valeur invalide "${val}" (nombre ≥ 0 attendu).`);
      }
    });
  });

  if (errors.length > 0) return { valid: false, errors };

  // Symétrie si non orienté
  if (!directed) {
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (matrix[i][j] !== matrix[j][i]) {
          errors.push(
            `Matrice non symétrique : M[${i}][${j}] = ${matrix[i][j]} ≠ M[${j}][${i}] = ${matrix[j][i]} ` +
            `(graphe non orienté).`
          );
        }
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Valide une liste de déclarations d'arêtes textuelles.
 * Formats acceptés :
 *   A-B          (non orienté, non valué)
 *   A->B         (orienté, non valué)
 *   A-B:4        (non orienté, valué)
 *   A->B:4       (orienté, valué)
 *
 * @param {string[]} lines
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateEdgeList(lines) {
  const errors = [];
  const PATTERN = /^(\S+)\s*(->|-)\s*(\S+?)(?::(-?\d+(?:\.\d+)?))?$/;

  lines.forEach((line, i) => {
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) return; // ligne vide ou commentaire
    if (!PATTERN.test(trimmed)) {
      errors.push(
        `Ligne ${i + 1} : format invalide → "${trimmed}". ` +
        `Exemples valides : A-B, A->B, A-B:4, A->B:4`
      );
    }
  });

  return { valid: errors.length === 0, errors };
}
