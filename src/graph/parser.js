/**
 * graph/parser.js
 * Parseurs de saisie textuelle → GraphModel canonique.
 *
 * Deux formats supportés (Cahier des charges §F1.2) :
 *   1. Liste d'arêtes  : A-B, A->B, A-B:4, A->B:-2
 *   2. Matrice d'adjacence : grille numérique avec en-têtes optionnels
 *
 * Chaque parseur retourne :
 *   { success: boolean, graph?: GraphModel, errors: string[] }
 */

// ── Parseur liste d'arêtes ────────────────────────────────────────────────────

/**
 * Parse une liste d'arêtes en texte brut.
 *
 * Règles :
 *   - Lignes vides et lignes commençant par # sont ignorées.
 *   - A-B  → non orienté, non valué
 *   - A->B → orienté, non valué
 *   - A-B:4   → non orienté, valué
 *   - A->B:-2 → orienté, valué (poids négatif OK pour Bellman-Ford)
 *   - Le type (orienté/valué) est inféré depuis la première arête non vide.
 *   - Les arcs mixtes (certains orientés, d'autres non) produisent une erreur.
 *
 * @param {string} text — texte brut saisi par l'utilisateur
 * @returns {{ success: boolean, graph?: GraphModel, errors: string[] }}
 */
export function parseEdgeList(text) {
  const errors = [];
  const lines  = text.split('\n');

  // Vertex names may not contain  -  >  :  (those are separators/weight markers).
  // ->  must come before  -  so the alternation does not short-circuit.
  const PATTERN = /^([^\s\-\->:]+)\s*(->|-)\s*([^\s\-\->:]+?)(?::(-?\d+(?:\.\d+)?))?$/;

  let inferredDirected = null;
  let inferredWeighted = false;

  const rawEdges  = [];
  const vertexSet = new Set();

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;

    const match = PATTERN.exec(trimmed);
    if (!match) {
      errors.push(`Ligne ${idx + 1} : format invalide → "${trimmed}".`);
      return;
    }

    const [, from, sep, to, weightStr] = match;
    const isDirected = sep === '->';
    const weight     = weightStr !== undefined ? parseFloat(weightStr) : null;

    // Inférence du type depuis la première arête
    if (inferredDirected === null) {
      inferredDirected = isDirected;
    } else if (inferredDirected !== isDirected) {
      errors.push(
        `Ligne ${idx + 1} : mélange d'arêtes orientées et non orientées. ` +
        `Utilisez soit "-" soit "->" de façon cohérente.`
      );
      return;
    }

    if (weight !== null) inferredWeighted = true;

    vertexSet.add(from);
    vertexSet.add(to);
    rawEdges.push({ from, to, weight });
  });

  if (errors.length > 0) return { success: false, errors };
  if (rawEdges.length === 0) {
    return { success: false, errors: ['Aucune arête trouvée. Vérifiez la saisie.'] };
  }

  const directed = inferredDirected ?? false;
  const weighted = inferredWeighted;

  const graph = {
    directed,
    weighted,
    vertices: [...vertexSet],
    edges: rawEdges.map(({ from, to, weight }) => ({
      from,
      to,
      weight: weighted ? (weight ?? null) : null,
    })),
  };

  return { success: true, graph, errors: [] };
}

// ── Parseur matrice d'adjacence ───────────────────────────────────────────────

/**
 * Parse une matrice d'adjacence en texte brut.
 *
 * Formats acceptés :
 *   - Grille de nombres séparés par espaces ou tabulations.
 *   - Première ligne optionnelle = en-têtes de sommets (non numériques).
 *   - Première colonne optionnelle = en-têtes de sommets (non numériques).
 *   - 0 = pas d'arête, >0 = arête (et poids si weighted=true).
 *
 * Exemple sans en-têtes (3 sommets auto-nommés 1,2,3) :
 *   0 1 1
 *   1 0 1
 *   1 1 0
 *
 * Exemple avec en-têtes :
 *   A B C
 *   0 1 1
 *   1 0 1
 *   1 1 0
 *
 * @param {string} text
 * @param {boolean} directed
 * @param {boolean} weighted  — si true, les valeurs > 0 sont des poids
 * @returns {{ success: boolean, graph?: GraphModel, errors: string[] }}
 */
export function parseAdjacencyMatrix(text, directed = false, weighted = false) {
  const errors = [];
  const rawLines = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  if (rawLines.length === 0) {
    return { success: false, errors: ['Matrice vide.'] };
  }

  // Détecte si la première ligne est une ligne d'en-têtes (contient des non-nombres)
  const firstCells = rawLines[0].split(/\s+/);
  const hasHeaders = firstCells.some((c) => isNaN(Number(c)));

  let headers    = [];
  let dataLines  = rawLines;

  if (hasHeaders) {
    headers   = firstCells;
    dataLines = rawLines.slice(1);
  }

  const n = dataLines.length;
  if (n === 0) {
    return { success: false, errors: ['Aucune ligne de données trouvée après les en-têtes.'] };
  }

  // Auto-nommage si pas d'en-têtes
  if (headers.length === 0) {
    headers = Array.from({ length: n }, (_, i) => String(i + 1));
  }

  if (headers.length !== n) {
    errors.push(
      `${headers.length} en-têtes trouvés mais ${n} lignes de données. ` +
      `La matrice doit être carrée.`
    );
    return { success: false, errors };
  }

  // Parse les données numériques — ignore la première cellule si c'est un en-tête de ligne
  const matrix = [];
  dataLines.forEach((line, i) => {
    const cells = line.split(/\s+/);

    // Si la première cellule correspond à un en-tête de ligne connu, on la retire
    let dataCells = cells;
    if (cells[0] === headers[i] || (hasHeaders && isNaN(Number(cells[0])))) {
      dataCells = cells.slice(1);
    }

    if (dataCells.length !== n) {
      errors.push(
        `Ligne ${i + 1} : ${dataCells.length} valeurs trouvées, ${n} attendues.`
      );
      return;
    }

    const row = dataCells.map((c, j) => {
      const v = Number(c);
      if (isNaN(v)) {
        errors.push(`Cellule (${i + 1},${j + 1}) : "${c}" n'est pas un nombre.`);
        return 0;
      }
      return v;
    });
    matrix.push(row);
  });

  if (errors.length > 0) return { success: false, errors };

  // Vérification symétrie pour graphe non orienté
  if (!directed) {
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (matrix[i][j] !== matrix[j][i]) {
          errors.push(
            `Matrice non symétrique : M[${i + 1}][${j + 1}] = ${matrix[i][j]} ≠ ` +
            `M[${j + 1}][${i + 1}] = ${matrix[j][i]} (graphe non orienté).`
          );
        }
      }
    }
    if (errors.length > 0) return { success: false, errors };
  }

  // Construction du graphe
  const edges = [];
  const seen  = new Set(); // évite les doublons A-B / B-A pour non orienté

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const val = matrix[i][j];
      if (val === 0) continue;

      const from = headers[i];
      const to   = headers[j];

      if (!directed) {
        const key = [Math.min(i, j), Math.max(i, j)].join('-');
        if (seen.has(key)) continue;
        seen.add(key);
      }

      edges.push({
        from,
        to,
        weight: weighted ? val : null,
      });
    }
  }

  const graph = {
    directed,
    weighted,
    vertices: headers,
    edges,
  };

  return { success: true, graph, errors: [] };
}
