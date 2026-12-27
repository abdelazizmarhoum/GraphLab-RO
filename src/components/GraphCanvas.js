/**
 * components/GraphCanvas.js
 * Interactive Whiteboard graph canvas powered by offline-bundled Cytoscape.js.
 *
 * Smart Layout Engine:
 *   - Directed graphs (≥2 vertices, ≥1 edge) → Layered left-to-right textbook layout
 *   - Undirected graphs (≤10 vertices)       → Crisp evenly-spaced Circle layout
 *   - Larger graphs (>10 vertices)           → Tuned high-repulsion deterministic Cose
 *   - Preserves existing node positions while editing the same graph
 *   - Built-in 1-tap Layout cycler & Fit button (hideable via showControls={false})
 */

import React, {
  useRef,
  useEffect,
  useState,
  forwardRef,
  useImperativeHandle,
} from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import useTheme from '../theme/useTheme';
import { GRAPH_COLOR_PALETTE, MONO_FONT } from '../theme/tokens';
import { CYTOSCAPE_JS } from '../assets/cytoscapeBundle';

const PALETTE_JSON = JSON.stringify(GRAPH_COLOR_PALETTE);

const LAYOUT_CYCLE = [
  { key: 'smart',  label: 'Auto' },
  { key: 'circle', label: 'Cercle' },
  { key: 'grid',   label: 'Grille' },
  { key: 'cose',   label: 'Force' },
];

const CYTOSCAPE_HTML = `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  html, body {
    width:100vw;
    height:100vh;
    overflow:hidden;
    background-color:#F8FAFC;
    background-image: radial-gradient(#CBD5E1 1.15px, transparent 1.15px);
    background-size: 20px 20px;
    transition: background-color 180ms ease;
  }
  body.dark {
    background-color:#0F172A;
    background-image: radial-gradient(#334155 1.15px, transparent 1.15px);
  }
  #cy { width:100%; height:100%; }
</style>
</head>
<body>
<div id="cy"></div>

<script>${CYTOSCAPE_JS}</script>

<script>
var cy = null;
var currentMode = 'view';
var selectedSource = null;
var isDark = false;
var lastGraph = null;
var COLOR_PALETTE = ${PALETTE_JSON};

function applyTheme(dark) {
  isDark = Boolean(dark);
  document.body.className = isDark ? 'dark' : '';
  if (cy && lastGraph) {
    cy.style(buildStyle(lastGraph.directed, isDark));
  }
}

// Compute clean left-to-right layered positions for directed graphs
function computeLayeredPositions(graphData) {
  var vertices = graphData.vertices || [];
  var edges = graphData.edges || [];
  var inDeg = {};
  var adj = {};
  vertices.forEach(function(v) { inDeg[v] = 0; adj[v] = []; });
  edges.forEach(function(e) {
    if (e.from !== e.to && adj[e.from] && inDeg[e.to] !== undefined) {
      adj[e.from].push(e.to);
      inDeg[e.to] += 1;
    }
  });

  var roots = vertices.filter(function(v) { return inDeg[v] === 0; });
  if (roots.length === 0 && vertices.length > 0) roots = [vertices[0]];

  var level = {};
  var queue = [];
  roots.forEach(function(r) {
    level[r] = 0;
    queue.push(r);
  });

  while (queue.length > 0) {
    var curr = queue.shift();
    var nextLvl = level[curr] + 1;
    (adj[curr] || []).forEach(function(n) {
      if (level[n] === undefined) {
        level[n] = nextLvl;
        queue.push(n);
      }
    });
  }

  var maxLvl = 0;
  Object.keys(level).forEach(function(k) {
    if (level[k] > maxLvl) maxLvl = level[k];
  });
  vertices.forEach(function(v) {
    if (level[v] === undefined) {
      maxLvl += 1;
      level[v] = maxLvl;
    }
  });

  // Group vertices by level
  var groups = {};
  vertices.forEach(function(v) {
    var l = level[v];
    if (!groups[l]) groups[l] = [];
    groups[l].push(v);
  });

  var positions = {};
  var colGap = 155;
  var rowGap = 115;
  Object.keys(groups).forEach(function(lKey) {
    var l = Number(lKey);
    var list = groups[lKey];
    var totalH = (list.length - 1) * rowGap;
    list.forEach(function(v, idx) {
      positions[v] = {
        x: l * colGap,
        y: idx * rowGap - totalH / 2,
      };
    });
  });

  return positions;
}

function getLayoutConfig(graphData, mode) {
  var vertices = graphData.vertices || [];
  var edges = graphData.edges || [];

  if (mode === 'circle') {
    return { name: 'circle', animate: false, padding: 48, avoidOverlap: true, spacingFactor: 1.25 };
  }
  if (mode === 'grid') {
    return { name: 'grid', animate: false, padding: 48, avoidOverlap: true, spacingFactor: 1.25 };
  }
  if (mode === 'breadthfirst') {
    return { name: 'breadthfirst', directed: Boolean(graphData.directed), animate: false, padding: 48, spacingFactor: 1.35 };
  }
  if (mode === 'cose') {
    return {
      name: 'cose',
      animate: false,
      randomize: false,
      nodeRepulsion: 12000,
      idealEdgeLength: 115,
      nodeOverlap: 26,
      padding: 48,
    };
  }

  // Smart automatic selection
  if (edges.length === 0) {
    return { name: 'circle', animate: false, padding: 48, avoidOverlap: true, spacingFactor: 1.2 };
  }
  if (graphData.directed && vertices.length >= 2) {
    var pos = computeLayeredPositions(graphData);
    return {
      name: 'preset',
      positions: function(node) { return pos[node.id()] || { x: 0, y: 0 }; },
      fit: true,
      padding: 48,
    };
  }
  if (vertices.length <= 10) {
    return { name: 'circle', animate: false, padding: 48, avoidOverlap: true, spacingFactor: 1.25 };
  }
  return {
    name: 'cose',
    animate: false,
    randomize: false,
    nodeRepulsion: 12000,
    idealEdgeLength: 115,
    nodeOverlap: 26,
    padding: 48,
  };
}

function initCy(graphData) {
  // Capture existing node positions if editing the same graph
  var prevPositions = {};
  var prevCount = 0;
  var overlapCount = 0;
  if (cy) {
    cy.nodes().forEach(function(n) {
      prevPositions[n.id()] = { x: n.position('x'), y: n.position('y') };
      prevCount += 1;
    });
    (graphData.vertices || []).forEach(function(v) {
      if (prevPositions[v]) overlapCount += 1;
    });
  }

  var preservePositions =
    prevCount > 0 &&
    (graphData.vertices || []).length > 0 &&
    overlapCount === (graphData.vertices || []).length &&
    overlapCount === prevCount;

  lastGraph = graphData;
  var elements = buildElements(graphData);

  if (cy) {
    cy.destroy();
  }

  var layoutCfg = preservePositions
    ? {
        name: 'preset',
        positions: function(node) { return prevPositions[node.id()] || { x: 0, y: 0 }; },
        fit: false,
      }
    : getLayoutConfig(graphData, 'smart');

  cy = cytoscape({
    container: document.getElementById('cy'),
    elements: elements,
    style: buildStyle(graphData.directed, isDark),
    layout: layoutCfg,
    userZoomingEnabled: true,
    userPanningEnabled: true,
    boxSelectionEnabled: false,
    minZoom: 0.35,
    maxZoom: 4,
  });

  if (!preservePositions) {
    cy.fit(undefined, 42);
  }

  attachHandlers();
  postToRN('READY', {});
}

function buildElements(graphData) {
  var nodes = (graphData.vertices || []).map(function(v) {
    return { data: { id: v, label: v } };
  });
  var edges = (graphData.edges || []).map(function(e, i) {
    return {
      data: {
        id: 'e' + i,
        source: e.from,
        target: e.to,
        label: (graphData.weighted && e.weight !== null && e.weight !== undefined) ? String(e.weight) : '',
        weight: e.weight,
      }
    };
  });
  return nodes.concat(edges);
}

function buildStyle(directed, dark) {
  var nodeBg       = dark ? '#6366F1' : '#4F46E5';
  var nodeBorder   = dark ? '#A5B4FC' : '#312E81';
  var edgeColor    = dark ? '#64748B' : '#94A3B8';
  var labelColor   = dark ? '#E2E8F0' : '#0F172A';
  var labelBg      = dark ? '#1E293B' : '#FFFFFF';
  var labelBorder  = dark ? '#334155' : '#E2E8F0';
  var highlightCol = dark ? '#22D3EE' : '#0891B2';

  return [
    {
      selector: 'node',
      style: {
        'background-color': nodeBg,
        'label': 'data(label)',
        'color': '#FFFFFF',
        'text-valign': 'center',
        'text-halign': 'center',
        'font-family': '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        'font-size': '13px',
        'font-weight': '700',
        'width': '42px',
        'height': '42px',
        'border-width': '2.5px',
        'border-color': nodeBorder,
        'overlay-padding': '6px',
      }
    },
    {
      selector: 'node.selected-source',
      style: {
        'background-color': '#F59E0B',
        'border-color': '#FEF3C7',
        'border-width': '3.5px',
      }
    },
    {
      selector: 'node.highlighted',
      style: {
        'background-color': highlightCol,
        'border-color': dark ? '#CFFAFE' : '#155E75',
        'border-width': '3.5px',
      }
    },
    {
      selector: 'edge',
      style: {
        'width': 2.2,
        'line-color': edgeColor,
        'target-arrow-color': edgeColor,
        'target-arrow-shape': directed ? 'triangle' : 'none',
        'arrow-scale': 1.1,
        'curve-style': 'bezier',
        'control-point-step-size': 48,
        'edge-distances': 'node-position',
        'label': 'data(label)',
        'font-family': 'Menlo, Consolas, monospace',
        'font-size': '11px',
        'font-weight': '700',
        'color': labelColor,
        'text-background-color': labelBg,
        'text-background-opacity': 1,
        'text-background-shape': 'roundrectangle',
        'text-background-padding': '4px',
        'text-border-color': labelBorder,
        'text-border-width': 1,
        'text-border-opacity': 1,
        'overlay-padding': '8px',
      }
    },
    {
      selector: 'edge.highlighted',
      style: {
        'line-color': highlightCol,
        'target-arrow-color': highlightCol,
        'width': 3.5,
      }
    },
    {
      selector: 'edge.mst-accepted',
      style: {
        'line-color': dark ? '#10B981' : '#059669',
        'width': 3.5,
      }
    },
    {
      selector: 'edge.mst-current',
      style: {
        'line-color': highlightCol,
        'width': 4.2,
      }
    },
    {
      selector: 'edge.mst-rejected',
      style: {
        'line-color': dark ? '#F87171' : '#DC2626',
        'line-style': 'dashed',
        'width': 2.8,
      }
    },
    {
      selector: 'edge.flow-empty',
      style: {
        'line-color': edgeColor,
        'target-arrow-color': edgeColor,
        'target-arrow-shape': 'triangle',
        'width': 2,
      }
    },
    {
      selector: 'edge.flow-active',
      style: {
        'line-color': nodeBg,
        'target-arrow-color': nodeBg,
        'target-arrow-shape': 'triangle',
        'width': 3,
      }
    },
    {
      selector: 'edge.flow-saturated',
      style: {
        'line-color': dark ? '#10B981' : '#059669',
        'target-arrow-color': dark ? '#10B981' : '#059669',
        'target-arrow-shape': 'triangle',
        'width': 3.4,
      }
    },
    {
      selector: 'edge.flow-path-fwd',
      style: {
        'line-color': highlightCol,
        'target-arrow-color': highlightCol,
        'target-arrow-shape': 'triangle',
        'width': 4.2,
      }
    },
    {
      selector: 'edge.flow-path-bwd',
      style: {
        'line-color': '#F59E0B',
        'target-arrow-color': '#F59E0B',
        'target-arrow-shape': 'triangle',
        'line-style': 'dashed',
        'width': 4,
      }
    },
    {
      selector: 'edge.residual-bwd',
      style: {
        'line-color': '#F59E0B',
        'target-arrow-color': '#F59E0B',
        'target-arrow-shape': 'triangle',
        'line-style': 'dashed',
        'width': 2.4,
      }
    },
    {
      selector: 'node.flow-source',
      style: {
        'background-color': highlightCol,
        'border-color': dark ? '#CFFAFE' : '#155E75',
        'border-width': '3.5px',
      }
    },
    {
      selector: 'node.flow-sink',
      style: {
        'background-color': dark ? '#10B981' : '#059669',
        'border-color': dark ? '#D1FAE5' : '#065F46',
        'border-width': '3.5px',
      }
    },
    {
      selector: 'edge.loop',
      style: { 'curve-style': 'loop' }
    },
  ];
}

function attachHandlers() {
  cy.on('tap', 'node', function(evt) {
    var node = evt.target;
    var id   = node.id();

    if (currentMode === 'delete') {
      cy.remove(node);
      cy.remove(cy.edges('[source = "' + id + '"], [target = "' + id + '"]'));
      postToRN('VERTEX_TAP', { id: id, action: 'deleted' });
      return;
    }

    if (currentMode === 'addEdge') {
      if (!selectedSource) {
        selectedSource = id;
        node.addClass('selected-source');
      } else {
        var src = selectedSource;
        cy.nodes().removeClass('selected-source');
        selectedSource = null;
        postToRN('EDGE_REQUEST', { from: src, to: id });
      }
      return;
    }

    postToRN('VERTEX_TAP', { id: id });
  });

  cy.on('tap', 'edge', function(evt) {
    var edge = evt.target;
    if (currentMode === 'delete') {
      var src = edge.data('source');
      var tgt = edge.data('target');
      cy.remove(edge);
      postToRN('EDGE_TAP', { from: src, to: tgt, action: 'deleted' });
      return;
    }
    postToRN('EDGE_TAP', {
      from: edge.data('source'),
      to: edge.data('target'),
      weight: edge.data('weight'),
    });
  });

  cy.on('tap', function(evt) {
    if (evt.target !== cy) return;
    if (currentMode === 'addVertex') {
      var pos = evt.position;
      postToRN('CANVAS_TAP', { x: pos.x, y: pos.y });
    }
  });
}

function handleMessage(msg) {
  try {
    var data = JSON.parse(msg);
    switch(data.type) {
      case 'SET_THEME':
        applyTheme(data.payload.isDark);
        break;
      case 'SET_GRAPH':
        initCy(data.payload);
        break;
      case 'SET_MODE':
        currentMode = data.payload;
        selectedSource = null;
        cy && cy.nodes().removeClass('selected-source');
        break;
      case 'ADD_VERTEX':
        if (cy) {
          cy.add({ data: { id: data.payload.id, label: data.payload.id } });
          if (data.payload.x !== undefined) {
            cy.getElementById(data.payload.id).position({ x: data.payload.x, y: data.payload.y });
          }
        }
        break;
      case 'ADD_EDGE':
        if (cy) {
          var p = data.payload;
          var edgeId = 'e' + Date.now();
          var label  = (p.weight !== null && p.weight !== undefined) ? String(p.weight) : '';
          cy.add({ data: { id: edgeId, source: p.from, target: p.to, label: label, weight: p.weight } });
        }
        break;
      case 'HIGHLIGHT_PATH':
        if (cy) {
          cy.elements().removeClass('highlighted');
          var path = data.payload || [];
          path.forEach(function(id) { cy.getElementById(id).addClass('highlighted'); });
          for (var i = 0; i < path.length - 1; i++) {
            cy.edges('[source = "' + path[i] + '"][target = "' + path[i+1] + '"]').addClass('highlighted');
            if (lastGraph && !lastGraph.directed) {
              cy.edges('[source = "' + path[i+1] + '"][target = "' + path[i] + '"]').addClass('highlighted');
            }
          }
        }
        break;
      case 'HIGHLIGHT_EDGES':
        if (cy) {
          cy.elements().removeClass('highlighted');
          var edgeList = data.payload || [];
          edgeList.forEach(function(e) {
            cy.getElementById(e.from).addClass('highlighted');
            cy.getElementById(e.to).addClass('highlighted');
            var direct = cy.edges('[source = "' + e.from + '"][target = "' + e.to + '"]');
            if (direct.length > 0) {
              direct.addClass('highlighted');
            } else {
              cy.edges('[source = "' + e.to + '"][target = "' + e.from + '"]').addClass('highlighted');
            }
          });
        }
        break;
      case 'SYNC_MST_STEP':
        if (cy) {
          cy.edges().remove();
          cy.nodes().removeClass('highlighted');
          var accepted = data.payload.accepted || [];
          var current = data.payload.current || null;
          var rejected = data.payload.rejected || null;

          accepted.forEach(function(e, idx) {
            var isLatest = current && e.from === current.from && e.to === current.to && e.weight === current.weight;
            cy.add({
              data: {
                id: 'mst_' + idx,
                source: e.from,
                target: e.to,
                label: e.weight !== null && e.weight !== undefined ? String(e.weight) : '',
              },
              classes: isLatest ? 'mst-current' : 'mst-accepted',
            });
            cy.getElementById(e.from).addClass('highlighted');
            cy.getElementById(e.to).addClass('highlighted');
          });

          if (rejected) {
            cy.add({
              data: {
                id: 'mst_rejected',
                source: rejected.from,
                target: rejected.to,
                label: rejected.weight !== null && rejected.weight !== undefined ? String(rejected.weight) : '',
              },
              classes: 'mst-rejected',
            });
          }
        }
        break;
      case 'SYNC_FLOW_STEP':
        if (cy) {
          cy.edges().remove();
          cy.nodes().removeClass('highlighted flow-source flow-sink');
          var fp = data.payload || {};
          if (fp.source) cy.getElementById(fp.source).addClass('flow-source');
          if (fp.sink)   cy.getElementById(fp.sink).addClass('flow-sink');

          var pathMap = {};
          (fp.path || []).forEach(function(arc) {
            pathMap[arc.edgeIndex + ':' + arc.type] = arc;
          });

          if (fp.viewMode === 'residual') {
            (fp.residualArcs || []).forEach(function(arc, idx) {
              var isOnPath = Boolean(pathMap[arc.edgeIndex + ':' + arc.type]);
              var cls = arc.type === 'backward'
                ? (isOnPath ? 'flow-path-bwd' : 'residual-bwd')
                : (isOnPath ? 'flow-path-fwd' : 'flow-active');
              cy.add({
                data: {
                  id: 'res_' + idx,
                  source: arc.from,
                  target: arc.to,
                  label: (arc.type === 'backward' ? '↩ ' : '') + String(arc.residual),
                },
                classes: cls,
              });
            });
          } else {
            (fp.edges || []).forEach(function(e, idx) {
              var onFwd = Boolean(pathMap[e.edgeIndex + ':forward']);
              var onBwd = Boolean(pathMap[e.edgeIndex + ':backward']);
              var cls = onBwd
                ? 'flow-path-bwd'
                : onFwd
                  ? 'flow-path-fwd'
                  : e.saturated
                    ? 'flow-saturated'
                    : e.flow > 0
                      ? 'flow-active'
                      : 'flow-empty';
              cy.add({
                data: {
                  id: 'flw_' + idx,
                  source: e.from,
                  target: e.to,
                  label: e.flow + '/' + e.capacity,
                },
                classes: cls,
              });
            });
          }
        }
        break;
      case 'HIGHLIGHT_COLORING':
        if (cy) {
          var coloring = data.payload || {};
          Object.keys(coloring).forEach(function(vid) {
            var node = cy.getElementById(vid);
            var colorIdx = coloring[vid] % COLOR_PALETTE.length;
            var hex = COLOR_PALETTE[colorIdx];
            node.style('background-color', hex);
            node.style('border-color', isDark ? '#F8FAFC' : '#0F172A');
          });
        }
        break;
      case 'CLEAR_HIGHLIGHT':
        if (cy) {
          cy.elements().removeClass('highlighted');
          var resetBg = isDark ? '#6366F1' : '#4F46E5';
          var resetBd = isDark ? '#A5B4FC' : '#312E81';
          cy.nodes().forEach(function(n) {
            n.style('background-color', resetBg);
            n.style('border-color', resetBd);
          });
        }
        break;
      case 'RESET_LAYOUT':
        if (cy && lastGraph) {
          var mode = (data.payload && data.payload.name) || 'smart';
          var cfg = getLayoutConfig(lastGraph, mode);
          cfg.animate = true;
          cfg.animationDuration = 280;
          var layout = cy.layout(cfg);
          layout.on('layoutstop', function() { cy && cy.fit(undefined, 42); });
          layout.run();
        }
        break;
      case 'FIT_VIEW':
        cy && cy.fit(undefined, 42);
        break;
      case 'SYNC_SHORTEST_PATH':
        if (cy) {
          cy.elements().removeClass('highlighted flow-source flow-sink');
          var sp = data.payload || {};
          (sp.fixed || []).forEach(function(id) {
            cy.getElementById(id).addClass('highlighted');
          });
          if (sp.source) cy.getElementById(sp.source).addClass('flow-source');
          if (sp.destination) cy.getElementById(sp.destination).addClass('flow-sink');
          var optPath = sp.path || [];
          for (var j = 0; j < optPath.length - 1; j++) {
            cy.edges('[source = "' + optPath[j] + '"][target = "' + optPath[j+1] + '"]').addClass('highlighted');
            if (lastGraph && !lastGraph.directed) {
              cy.edges('[source = "' + optPath[j+1] + '"][target = "' + optPath[j] + '"]').addClass('highlighted');
            }
          }
        }
        break;
    }
  } catch(e) {
    // ignore malformed messages
  }
}

document.addEventListener('message', function(e) { handleMessage(e.data); });
window.addEventListener('message',   function(e) { handleMessage(e.data); });

function postToRN(type, payload) {
  var msg = JSON.stringify({ type: type, payload: payload });
  if (window.ReactNativeWebView) {
    window.ReactNativeWebView.postMessage(msg);
  }
}
</script>
</body>
</html>`;

const GraphCanvas = forwardRef(function GraphCanvas(
  { onVertexTap, onEdgeTap, onCanvasTap, onEdgeRequest, style, showControls = true },
  ref
) {
  const { isDark, colors, radius } = useTheme();
  const webViewRef = useRef(null);
  const loadedRef = useRef(false);
  const pendingGraphRef = useRef(null);
  const [layoutIdx, setLayoutIdx] = useState(0);

  function send(type, payload) {
    webViewRef.current?.injectJavaScript(
      `handleMessage(${JSON.stringify(JSON.stringify({ type, payload }))});true;`
    );
  }

  useEffect(() => {
    if (loadedRef.current) {
      send('SET_THEME', { isDark });
    }
  }, [isDark]);

  useImperativeHandle(ref, () => ({
    setGraph(graph) {
      pendingGraphRef.current = graph;
      if (loadedRef.current) {
        send('SET_THEME', { isDark });
        send('SET_GRAPH', graph);
      }
    },
    setMode(mode) {
      send('SET_MODE', mode);
    },
    addVertex(id, x, y) {
      send('ADD_VERTEX', { id, x, y });
    },
    addEdge(from, to, weight) {
      send('ADD_EDGE', { from, to, weight: weight ?? null });
    },
    highlightPath(vertexIds) {
      send('HIGHLIGHT_PATH', vertexIds);
    },
    highlightEdges(edges) {
      send('HIGHLIGHT_EDGES', edges);
    },
    syncMstStep(accepted, current, rejected) {
      send('SYNC_MST_STEP', { accepted, current, rejected });
    },
    syncFlowStep(payload) {
      send('SYNC_FLOW_STEP', payload);
    },
    highlightColoring(coloringMap) {
      send('HIGHLIGHT_COLORING', coloringMap);
    },
    clearHighlight() {
      send('CLEAR_HIGHLIGHT', {});
    },
    resetLayout(name = 'smart') {
      send('RESET_LAYOUT', { name });
    },
    fit() {
      send('FIT_VIEW', {});
    },
    syncShortestPath(payload) {
      send('SYNC_SHORTEST_PATH', payload);
    },
  }));

  function handleLoadEnd() {
    loadedRef.current = true;
    send('SET_THEME', { isDark });
    if (pendingGraphRef.current) {
      send('SET_GRAPH', pendingGraphRef.current);
    }
  }

  function handleCycleLayout() {
    const nextIdx = (layoutIdx + 1) % LAYOUT_CYCLE.length;
    setLayoutIdx(nextIdx);
    send('RESET_LAYOUT', { name: LAYOUT_CYCLE[nextIdx].key });
  }

  function handleMessage(event) {
    try {
      const { type, payload } = JSON.parse(event.nativeEvent.data);
      if (type === 'VERTEX_TAP')   onVertexTap?.(payload);
      if (type === 'EDGE_TAP')     onEdgeTap?.(payload);
      if (type === 'CANVAS_TAP')   onCanvasTap?.(payload);
      if (type === 'EDGE_REQUEST') onEdgeRequest?.(payload);
    } catch {
      // ignore
    }
  }

  return (
    <View style={[styles.wrap, { backgroundColor: colors.canvasBg }, style]}>
      <WebView
        ref={webViewRef}
        source={{ html: CYTOSCAPE_HTML }}
        style={[styles.webview, { backgroundColor: colors.canvasBg }]}
        originWhitelist={['*']}
        onLoadEnd={handleLoadEnd}
        onMessage={handleMessage}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        overScrollMode="never"
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
      />

      {showControls ? (
        <View
          style={[
            styles.controlsPill,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.pill,
            },
          ]}
        >
          <TouchableOpacity
            onPress={handleCycleLayout}
            activeOpacity={0.75}
            style={styles.ctrlItem}
          >
            <Ionicons name="grid-outline" size={13} color={colors.primary} />
            <Text style={[styles.ctrlText, { color: colors.textSecondary }]}>
              {LAYOUT_CYCLE[layoutIdx].label}
            </Text>
          </TouchableOpacity>
          <View style={[styles.ctrlSep, { backgroundColor: colors.border }]} />
          <TouchableOpacity
            onPress={() => send('FIT_VIEW', {})}
            activeOpacity={0.75}
            style={styles.ctrlIconOnly}
          >
            <Ionicons name="scan-outline" size={14} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
});

export default GraphCanvas;

const styles = StyleSheet.create({
  wrap: { flex: 1, position: 'relative' },
  webview: { flex: 1 },
  controlsPill: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 4,
    paddingVertical: 2,
    opacity: 0.94,
  },
  ctrlItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  ctrlText: {
    fontSize: 10,
    fontWeight: '700',
    fontFamily: MONO_FONT,
  },
  ctrlSep: {
    width: 1,
    height: 14,
  },
  ctrlIconOnly: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
});
