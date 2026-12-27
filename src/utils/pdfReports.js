/**
 * utils/pdfReports.js
 * Academic PDF report generator (expo-print + expo-sharing) with embedded
 * crisp vector SVG graph diagram and modular algorithm sections.
 */

import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { analyzeGraph } from '../algorithms/properties';
import { dijkstra } from '../algorithms/dijkstra';
import { bellmanFord } from '../algorithms/bellmanFord';
import { floydWarshall } from '../algorithms/floydWarshall';
import { kruskal } from '../algorithms/kruskal';
import { prim } from '../algorithms/prim';
import { fordFulkerson } from '../algorithms/fordFulkerson';
import { colorGraph } from '../algorithms/coloring';
import { graphToEdgeList } from './exporters';

const PDF_COLOR_PALETTE = [
  '#6366F1', '#06B6D4', '#10B981', '#F59E0B',
  '#EC4899', '#8B5CF6', '#EF4444', '#14B8A6',
];

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Vector SVG Graph Renderer (100% Offline, Crisp Print Quality) ─────────────
export function renderGraphSvg(graph, coloringMap = null) {
  const { vertices, edges, directed, weighted } = graph;
  const width = 640;
  const height = 270;
  if (vertices.length === 0) {
    return `<div class="muted">Graphe vide</div>`;
  }

  // Compute smart coordinates (layered left-to-right for directed, circle for undirected)
  const positions = {};
  if (directed && vertices.length >= 2 && edges.length > 0) {
    const inDeg = Object.fromEntries(vertices.map((v) => [v, 0]));
    const adj = Object.fromEntries(vertices.map((v) => [v, []]));
    edges.forEach((e) => {
      if (e.from !== e.to && adj[e.from] && inDeg[e.to] !== undefined) {
        adj[e.from].push(e.to);
        inDeg[e.to] += 1;
      }
    });
    let roots = vertices.filter((v) => inDeg[v] === 0);
    if (roots.length === 0) roots = [vertices[0]];
    const level = {};
    const queue = [];
    roots.forEach((r) => { level[r] = 0; queue.push(r); });
    while (queue.length > 0) {
      const curr = queue.shift();
      adj[curr].forEach((n) => {
        if (level[n] === undefined) {
          level[n] = level[curr] + 1;
          queue.push(n);
        }
      });
    }
    let maxLvl = Math.max(0, ...Object.values(level));
    vertices.forEach((v) => {
      if (level[v] === undefined) { maxLvl += 1; level[v] = maxLvl; }
    });
    const groups = {};
    vertices.forEach((v) => {
      if (!groups[level[v]]) groups[level[v]] = [];
      groups[level[v]].push(v);
    });
    const padX = 64;
    const padY = 44;
    const colCount = Math.max(maxLvl, 1);
    Object.entries(groups).forEach(([lKey, list]) => {
      const x = maxLvl === 0 ? width / 2 : padX + (Number(lKey) / colCount) * (width - padX * 2);
      list.forEach((v, idx) => {
        const y = list.length === 1
          ? height / 2
          : padY + (idx / (list.length - 1)) * (height - padY * 2);
        positions[v] = { x, y };
      });
    });
  } else {
    const cx = width / 2;
    const cy = height / 2;
    const rx = Math.min(width * 0.36, 210);
    const ry = Math.min(height * 0.36, 98);
    vertices.forEach((v, i) => {
      const angle = (2 * Math.PI * i) / vertices.length - Math.PI / 2;
      positions[v] = { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) };
    });
  }

  const r = 18;
  const edgeSvgs = edges.map((e) => {
    const p1 = positions[e.from];
    const p2 = positions[e.to];
    if (!p1 || !p2) return '';
    if (e.from === e.to) {
      return `<circle cx="${p1.x}" cy="${p1.y - r - 8}" r="12" fill="none" stroke="#64748B" stroke-width="1.8" />`;
    }
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dist = Math.hypot(dx, dy) || 1;
    const x1 = p1.x + (dx / dist) * r;
    const y1 = p1.y + (dy / dist) * r;
    const x2 = p2.x - (dx / dist) * (directed ? r + 6 : r);
    const y2 = p2.y - (dy / dist) * (directed ? r + 6 : r);
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const label = weighted && e.weight !== null && e.weight !== undefined ? String(e.weight) : '';
    return `
      <line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"
        stroke="#64748B" stroke-width="1.8" ${directed ? 'marker-end="url(#arrow)"' : ''} />
      ${label ? `
        <rect x="${(mx - 12).toFixed(1)}" y="${(my - 9).toFixed(1)}" width="24" height="18" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1" />
        <text x="${mx.toFixed(1)}" y="${(my + 4).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" font-family="monospace" fill="#0F172A">${esc(label)}</text>
      ` : ''}
    `;
  }).join('');

  const nodeSvgs = vertices.map((v) => {
    const p = positions[v];
    const colorIdx = coloringMap && coloringMap[v] !== undefined ? coloringMap[v] : null;
    const fill = colorIdx !== null
      ? PDF_COLOR_PALETTE[colorIdx % PDF_COLOR_PALETTE.length]
      : '#4F46E5';
    return `
      <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r}" fill="${fill}" stroke="#1E1B4B" stroke-width="2" />
      <text x="${p.x.toFixed(1)}" y="${(p.y + 4).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#FFFFFF">${esc(v)}</text>
    `;
  }).join('');

  return `
    <div class="svg-box">
      <svg viewBox="0 0 ${width} ${height}" width="100%" height="230" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
          </marker>
        </defs>
        ${edgeSvgs}
        ${nodeSvgs}
      </svg>
    </div>
  `;
}

// ── Section Builders ──────────────────────────────────────────────────────────

function renderMatrixTable(title, vertices, matrix, isWeight = false) {
  if (!vertices || vertices.length === 0) return '';
  const headers = vertices.map((v) => `<th>${esc(v)}</th>`).join('');
  const rows = matrix.map((row, rIdx) => {
    const cells = row.map((val) => {
      const display = isWeight ? (val === null ? '∞' : val) : val;
      const active = isWeight ? val !== null : val > 0;
      return `<td class="${active ? 'cell-hi' : 'cell-muted'}">${esc(display)}</td>`;
    }).join('');
    return `<tr><th>${esc(vertices[rIdx])}</th>${cells}</tr>`;
  }).join('');

  return `
    <h3>${esc(title)}</h3>
    <table>
      <thead><tr><th>#</th>${headers}</tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function buildAnalysisSection(graph) {
  const res = analyzeGraph(graph);
  const degreeItems = graph.vertices.map((v) => {
    const d = res.degrees[v];
    return graph.directed
      ? `<span class="chip"><b>${esc(v)}</b> in:${d.in} out:${d.out}</span>`
      : `<span class="chip"><b>${esc(v)}</b> d=${d}</span>`;
  }).join('');

  const topoHtml = graph.directed
    ? `<tr><td>Tri topologique (DAG)</td><td><b>${res.topological.isDag ? 'DAG' : 'Cyclique'}</b> — ${esc(res.topological.isDag ? res.topological.order.join(' → ') : res.topological.reason)}</td></tr>
       <tr><td>Composantes fortement connexes</td><td>${res.sccs.map((c, i) => `C${i + 1}={${c.join(', ')}}`).join(' · ')}</td></tr>`
    : '';

  return `
    <section class="card">
      <h2>1. Analyse structurelle &amp; Matrices</h2>
      <div class="kpi-row">
        <div class="kpi"><div class="kpi-val">${res.order}</div><div class="kpi-lbl">Ordre |V|</div></div>
        <div class="kpi"><div class="kpi-val">${res.size}</div><div class="kpi-lbl">Taille |E|</div></div>
        <div class="kpi"><div class="kpi-val">${res.degreeMaximum}</div><div class="kpi-lbl">Degré max Δ(G)</div></div>
      </div>
      <div class="chips">${degreeItems}</div>
      <table class="kv-table">
        <tbody>
          <tr><td>Simple / Multigraphe</td><td><b>${res.simple ? 'Graphe simple' : 'Multigraphe'}</b> — ${esc(res.justifications.simple)}</td></tr>
          <tr><td>${graph.directed ? 'Fortement connexe' : 'Connexe'}</td><td><b>${res.connected ? 'Oui' : 'Non'}</b> — ${esc(res.justifications.connected)}</td></tr>
          <tr><td>Complet</td><td><b>${res.complete ? 'Oui' : 'Non'}</b> — ${esc(res.justifications.complete)}</td></tr>
          <tr><td>Eulérien</td><td><b>${esc(res.eulerian.type)}</b> — ${esc(res.eulerian.reason)}</td></tr>
          <tr><td>Hamiltonien</td><td><b>${res.hamiltonian.hasCycle ? 'Circuit' : res.hamiltonian.hasPath ? 'Chemin' : 'Aucun'}</b> — ${esc(res.hamiltonian.cycle.length ? res.hamiltonian.cycle.join(' → ') : res.hamiltonian.path.length ? res.hamiltonian.path.join(' → ') : res.hamiltonian.reason)}</td></tr>
          ${topoHtml}
        </tbody>
      </table>
      ${renderMatrixTable("Matrice d'adjacence (0/1)", res.matrix.vertices, res.matrix.matrix, false)}
      ${res.weightMatrix ? renderMatrixTable('Matrice des poids', res.weightMatrix.vertices, res.weightMatrix.matrix, true) : ''}
    </section>
  `;
}

function buildShortestPathSection(graph, source, destination) {
  if (!graph.weighted || graph.vertices.length < 2) {
    return `<section class="card"><h2>Plus Court Chemin</h2><p class="muted">Requiert un graphe valué d'au moins 2 sommets.</p></section>`;
  }
  const hasNeg = graph.edges.some((e) => e.weight < 0);
  const res = hasNeg
    ? bellmanFord(graph, source, destination)
    : dijkstra(graph, source, destination);
  if (!res.ok) {
    return `<section class="card"><h2>Plus Court Chemin</h2><p class="muted">${esc(res.error?.message)}</p></section>`;
  }

  const showFixed = res.algorithm === 'dijkstra';
  const headers = graph.vertices.map((v) => `<th>d(${esc(v)})</th>`).join('') + (showFixed ? '<th>Fixé</th>' : '');
  const rows = res.trace.map((step) => {
    const label = step.phase === 'negative-cycle-detection' ? 'Vérif.' : (step.label || step.iteration);
    const cells = graph.vertices.map((v) => {
      if (step.label === 'Init') return `<td>${step.d[v] ?? '∞'}</td>`;
      if (showFixed && step.fixedVertices?.includes(v)) return `<td class="cell-muted">—</td>`;
      const d = step.d[v];
      if (d === null || d === undefined) return `<td class="cell-muted">∞</td>`;
      return `<td>${step.pred[v] ? `${d};${esc(step.pred[v])}` : d}</td>`;
    }).join('');
    const fixedCell = showFixed
      ? `<td><b>${step.selected ? `${esc(step.selected)}(${step.selectedCost})` : `${esc(step.fixedVertices?.[0] || '')}(0)`}</b></td>`
      : '';
    return `<tr><th>${esc(label)}</th>${cells}${fixedCell}</tr>`;
  }).join('');

  const fw = floydWarshall(graph);
  const fwHtml = fw.ok && graph.vertices.length <= 10
    ? renderMatrixTable('Floyd–Warshall — Matrice finale des distances', fw.vertices, fw.matrix, true)
    : '';

  return `
    <section class="card">
      <h2>Plus Court Chemin (${res.algorithm === 'dijkstra' ? 'Dijkstra' : 'Bellman-Ford'})</h2>
      <p><b>Source :</b> ${esc(source)} &nbsp;·&nbsp; <b>Destination :</b> ${esc(destination)}</p>
      ${res.negativeCycle?.detected
        ? `<div class="alert-danger">⚠ Circuit négatif détecté : ${esc(res.negativeCycle.vertices.join(' → '))}</div>`
        : `<div class="result-box">
             <div><b>Chemin optimal :</b> ${esc(res.path.length ? res.path.join(' → ') : 'Aucun')}</div>
             <div><b>Coût total :</b> ${res.cost === null ? '∞' : res.cost}</div>
             ${res.sum ? `<div class="mono">Somme : ${esc(res.sum.formula)} = ${esc(res.sum.values.join(' + '))} = <b>${res.sum.total}</b></div>` : ''}
           </div>`
      }
      <h3>Tableau cumulatif des itérations</h3>
      <table>
        <thead><tr><th>Itér.</th>${headers}</tr></thead>
        <tbody>${rows}</tbody>
      </table>
      ${fwHtml}
    </section>
  `;
}

function buildMstSection(graph) {
  const kRes = kruskal(graph);
  if (!kRes.ok) {
    return `<section class="card"><h2>Arbre Couvrant Minimal (Kruskal &amp; Prim)</h2><p class="muted">${esc(kRes.error?.message)}</p></section>`;
  }
  const pRes = prim(graph, graph.vertices[0]);
  const rows = kRes.trace.map((t) => `
    <tr>
      <td>#${t.step}</td>
      <td><b>${esc(t.from)} — ${esc(t.to)}</b></td>
      <td>${t.weight}</td>
      <td class="${t.decision === 'accepted' ? 'ok' : 'ko'}">${t.decision === 'accepted' ? 'Acceptée' : 'Rejetée'}</td>
      <td>${t.runningWeight}</td>
    </tr>
  `).join('');

  return `
    <section class="card">
      <h2>Arbre Couvrant de Poids Minimal (Kruskal &amp; Prim)</h2>
      <div class="result-box">
        <div><b>Poids total minimal :</b> ${kRes.totalWeight} (${kRes.isConnected ? 'Arbre couvrant' : `Forêt : ${kRes.componentsCount} composantes`})</div>
        <div><b>Arêtes retenues (Kruskal) :</b> ${kRes.mstEdges.map((e) => `${esc(e.from)}—${esc(e.to)}(${e.weight})`).join(', ')}</div>
        ${pRes.ok ? `<div><b>Vérification Prim (départ ${esc(pRes.startVertex)}) :</b> Poids = ${pRes.totalWeight}</div>` : ''}
        ${kRes.sum ? `<div class="mono">Somme : ${esc(kRes.sum.formula)} = ${esc(kRes.sum.values.join(' + '))} = <b>${kRes.sum.total}</b></div>` : ''}
      </div>
      <h3>Trace Kruskal (arêtes triées par poids)</h3>
      <table>
        <thead><tr><th>#</th><th>Arête</th><th>Poids</th><th>Décision</th><th>Cumul</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </section>
  `;
}

function buildFlowSection(graph, source, sink) {
  const res = fordFulkerson(graph, source, sink, { method: 'bfs' });
  if (!res.ok) {
    return `<section class="card"><h2>Flot Maximal (Ford–Fulkerson / Edmonds–Karp)</h2><p class="muted">${esc(res.error?.message)}</p></section>`;
  }
  const stepRows = res.trace.filter((s) => s.iteration > 0).map((s) => `
    <tr>
      <td>#${s.iteration}</td>
      <td class="mono">${esc(s.pathVertices.join(' → '))}${s.usesBackwardEdge ? ' ↩' : ''}</td>
      <td class="mono">${esc(s.bottleneckFormula)}</td>
      <td><b>${s.totalFlow}</b></td>
    </tr>
  `).join('');

  return `
    <section class="card">
      <h2>Flot Maximal &amp; Coupe Minimale (Edmonds–Karp)</h2>
      <div class="result-box">
        <div><b>Source :</b> ${esc(source)} &nbsp;·&nbsp; <b>Puits :</b> ${esc(sink)} &nbsp;·&nbsp; <b>Flot maximal :</b> ${res.maxFlow}</div>
        <div class="mono">Coupe minimale : S = { ${esc(res.minCut.S.join(', '))} } | T = { ${esc(res.minCut.T.join(', '))} } · Capacité = <b>${res.minCut.cutCapacity}</b></div>
        <div><b>Conservation du flot :</b> ${res.conservation.valid ? '✓ Vérifiée' : 'Erreur'}</div>
      </div>
      ${stepRows ? `
        <h3>Chemins augmentants</h3>
        <table>
          <thead><tr><th>#</th><th>Chemin</th><th>Goulot Δ</th><th>Flot cumulé</th></tr></thead>
          <tbody>${stepRows}</tbody>
        </table>
      ` : '<p class="muted">Aucun chemin augmentant trouvé.</p>'}
    </section>
  `;
}

function buildColoringSection(graph) {
  const res = colorGraph(graph);
  if (!res.ok) {
    return `<section class="card"><h2>Coloration exacte</h2><p class="muted">${esc(res.error?.message)}</p></section>`;
  }
  const classRows = res.classes.map((members, idx) => {
    const hex = PDF_COLOR_PALETTE[idx % PDF_COLOR_PALETTE.length];
    return `
      <tr>
        <td><span class="dot" style="background:${hex}"></span> Couleur ${idx + 1}</td>
        <td class="mono">${esc(members.join(', '))}</td>
      </tr>
    `;
  }).join('');

  return `
    <section class="card">
      <h2>Coloration exacte</h2>
      <div class="result-box">
        <b>Nombre chromatique χ(G) = ${res.chromaticNumber}</b>
      </div>
      <table>
        <thead><tr><th>Classe de couleur</th><th>Sommets (ensemble stable)</th></tr></thead>
        <tbody>${classRows}</tbody>
      </table>
    </section>
  `;
}

// ── Master HTML Builder ───────────────────────────────────────────────────────

const REPORT_TITLES = {
  full:          'Rapport Complet',
  analyze:       'Rapport — Analyse & Matrices',
  shortest_path: 'Rapport — Plus Court Chemin',
  mst:           'Rapport — Arbre Couvrant Minimal',
  flow:          'Rapport — Flot Maximal',
  coloring:      'Rapport — Coloration',
};

export function buildReportHtml({
  graph,
  graphName = 'Graphe',
  type = 'full',
  source = null,
  destination = null,
}) {
  const src = source || graph.vertices[0] || '';
  const dst = destination || graph.vertices[graph.vertices.length - 1] || '';
  const dateStr = new Date().toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const coloringPreview = type === 'coloring' ? colorGraph(graph) : null;
  const svgDiagram = renderGraphSvg(
    graph,
    coloringPreview?.ok ? coloringPreview.coloring : null
  );

  const sections = [];
  if (type === 'full' || type === 'analyze') {
    sections.push(buildAnalysisSection(graph));
  }
  if (type === 'shortest_path' || (type === 'full' && graph.weighted && graph.vertices.length >= 2)) {
    sections.push(buildShortestPathSection(graph, src, dst));
  }
  if (type === 'mst' || (type === 'full' && !graph.directed && graph.weighted)) {
    sections.push(buildMstSection(graph));
  }
  if (type === 'flow' || (type === 'full' && graph.directed && graph.weighted && graph.vertices.length >= 2)) {
    sections.push(buildFlowSection(graph, src, dst));
  }
  if (type === 'coloring' || (type === 'full' && graph.vertices.length > 0 && graph.vertices.length <= 12)) {
    sections.push(buildColoringSection(graph));
  }

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>${esc(graphName)} — GraphLab RO</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0F172A; margin: 28px; font-size: 12px; line-height: 1.5; }
    header { border-bottom: 2px solid #4F46E5; padding-bottom: 12px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-end; }
    .brand { color: #4F46E5; font-weight: 800; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; }
    h1 { margin: 2px 0 4px; font-size: 20px; color: #0F172A; }
    h2 { font-size: 14px; color: #4F46E5; margin: 0 0 10px; border-bottom: 1px solid #E2E8F0; padding-bottom: 5px; }
    h3 { font-size: 12px; color: #334155; margin: 12px 0 6px; }
    .meta { color: #64748B; font-size: 11px; }
    .badge { display: inline-block; background: #EEF2FF; color: #4F46E5; border: 1px solid #C7D2FE; padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 700; margin-right: 5px; }
    .card { border: 1px solid #E2E8F0; border-radius: 10px; padding: 14px; margin-bottom: 14px; page-break-inside: avoid; }
    .svg-box { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 8px; margin-bottom: 10px; }
    .code { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 8px 10px; font-family: Menlo, Consolas, monospace; font-size: 11px; white-space: pre-wrap; color: #334155; }
    .kpi-row { display: flex; gap: 10px; margin-bottom: 10px; }
    .kpi { flex: 1; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 8px; text-align: center; }
    .kpi-val { font-size: 18px; font-weight: 800; color: #4F46E5; font-family: monospace; }
    .kpi-lbl { font-size: 10px; color: #64748B; font-weight: 600; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
    .chip { background: #F1F5F9; border: 1px solid #E2E8F0; border-radius: 6px; padding: 3px 8px; font-family: monospace; font-size: 11px; }
    table { width: 100%; border-collapse: collapse; margin-top: 4px; font-size: 11px; }
    th, td { border: 1px solid #CBD5E1; padding: 5px 7px; text-align: center; }
    th { background: #F1F5F9; color: #1E293B; font-weight: 700; }
    .kv-table td { text-align: left; }
    .kv-table td:first-child { width: 32%; font-weight: 600; color: #475569; background: #F8FAFC; }
    .cell-hi { background: #EEF2FF; color: #4F46E5; font-weight: 700; }
    .cell-muted { color: #94A3B8; }
    .result-box { background: #ECFEFF; border: 1px solid #A5F3FC; border-radius: 8px; padding: 10px; margin: 8px 0; }
    .alert-danger { background: #FEF2F2; border: 1px solid #FECACA; color: #B91C1C; border-radius: 8px; padding: 10px; margin: 8px 0; font-weight: 600; }
    .mono { font-family: Menlo, Consolas, monospace; font-size: 11px; margin-top: 4px; }
    .ok { color: #059669; font-weight: 700; }
    .ko { color: #DC2626; font-weight: 700; }
    .dot { display: inline-block; width: 10px; height: 10px; border-radius: 5px; margin-right: 6px; vertical-align: middle; }
    .muted { color: #94A3B8; font-style: italic; }
    footer { margin-top: 20px; border-top: 1px solid #E2E8F0; padding-top: 8px; text-align: center; font-size: 10px; color: #94A3B8; }
  </style>
</head>
<body>
  <header>
    <div>
      <div class="brand">GraphLab RO · ${esc(REPORT_TITLES[type] || 'Rapport PDF')}</div>
      <h1>${esc(graphName)}</h1>
      <div>
        <span class="badge">${graph.directed ? 'Orienté' : 'Non orienté'}</span>
        <span class="badge">${graph.weighted ? 'Valué' : 'Non valué'}</span>
        <span class="badge">${graph.vertices.length} sommets · ${graph.edges.length} arêtes</span>
      </div>
    </div>
    <div class="meta">${esc(dateStr)}</div>
  </header>

  <section class="card">
    <h2>Représentation du graphe</h2>
    ${svgDiagram}
    <div class="code">${esc(graphToEdgeList(graph))}</div>
  </section>

  ${sections.join('\n')}

  <footer>Généré hors ligne par GraphLab RO · Marhoum Abdelaziz · github.com/abdelazizmarhoum</footer>
</body>
</html>`;
}

export async function exportPdfReport({
  graph,
  graphName = 'Graphe',
  type = 'full',
  source = null,
  destination = null,
}) {
  const html = buildReportHtml({ graph, graphName, type, source, destination });
  const { uri } = await Print.printToFileAsync({ html });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: `${REPORT_TITLES[type] || 'Rapport PDF'} — ${graphName}`,
      UTI: 'com.adobe.pdf',
    });
  }
  return uri;
}
