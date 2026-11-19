/**
 * components/GraphCanvas.js
 * Visualiseur de graphe basé sur Cytoscape.js dans une WebView.
 *
 * Communication RN ↔ WebView via postMessage / onMessage :
 *   RN → WebView : JSON.stringify({ type, payload })
 *   WebView → RN : JSON.stringify({ type, payload })
 *
 * Types de messages RN → WebView :
 *   'SET_GRAPH'      payload: GraphModel          — charge un graphe complet
 *   'SET_MODE'       payload: 'view'|'addVertex'|'addEdge'|'delete'
 *   'HIGHLIGHT_PATH' payload: string[]            — liste de sommets d'un chemin
 *   'CLEAR_HIGHLIGHT'
 *   'RESET_LAYOUT'
 *
 * Types de messages WebView → RN :
 *   'VERTEX_TAP'     payload: { id }
 *   'EDGE_TAP'       payload: { from, to }
 *   'CANVAS_TAP'     payload: { x, y }            — tap sur fond vide
 *   'READY'                                        — Cytoscape initialisé
 */

import React, { useRef, forwardRef, useImperativeHandle } from 'react';
import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

// ── HTML inline envoyé à la WebView ─────────────────────────────────────────
const CYTOSCAPE_HTML = `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { background:#f8fafc; overflow:hidden; width:100vw; height:100vh; }
  #cy { width:100%; height:100%; }
</style>
</head>
<body>
<div id="cy"></div>

<!-- Cytoscape.js CDN -->
<script src="https://cdnjs.cloudflare.com/ajax/libs/cytoscape/3.29.2/cytoscape.min.js"></script>

<script>
var cy = null;
var currentMode = 'view';
var selectedSource = null;

// ── Palette de couleurs pour la coloration ──────────────────────────────
var COLOR_PALETTE = [
  '#ef4444','#f97316','#eab308','#22c55e',
  '#06b6d4','#6366f1','#ec4899','#14b8a6',
];

// ── Initialisation Cytoscape ────────────────────────────────────────────
function initCy(graphData) {
  var elements = buildElements(graphData);

  if (cy) {
    cy.destroy();
  }

  cy = cytoscape({
    container: document.getElementById('cy'),
    elements: elements,
    style: buildStyle(graphData.directed),
    layout: { name: 'cose', animate: false, padding: 40 },
    userZoomingEnabled: true,
    userPanningEnabled: true,
    boxSelectionEnabled: false,
    minZoom: 0.3,
    maxZoom: 4,
  });

  attachHandlers(graphData.directed, graphData.weighted);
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
        label: (graphData.weighted && e.weight !== null) ? String(e.weight) : '',
        weight: e.weight,
      }
    };
  });
  return nodes.concat(edges);
}

function buildStyle(directed) {
  return [
    {
      selector: 'node',
      style: {
        'background-color': '#1a56db',
        'label': 'data(label)',
        'color': '#fff',
        'text-valign': 'center',
        'text-halign': 'center',
        'font-size': '14px',
        'font-weight': 'bold',
        'width': '40px',
        'height': '40px',
        'border-width': '2px',
        'border-color': '#1e40af',
        'overlay-padding': '6px',
      }
    },
    {
      selector: 'node.selected-source',
      style: {
        'background-color': '#f59e0b',
        'border-color': '#d97706',
      }
    },
    {
      selector: 'node.highlighted',
      style: {
        'background-color': '#10b981',
        'border-color': '#059669',
      }
    },
    {
      selector: 'edge',
      style: {
        'width': 2,
        'line-color': '#94a3b8',
        'target-arrow-color': '#94a3b8',
        'target-arrow-shape': directed ? 'triangle' : 'none',
        'curve-style': 'bezier',
        'label': 'data(label)',
        'font-size': '12px',
        'color': '#374151',
        'text-background-color': '#fff',
        'text-background-opacity': 1,
        'text-background-padding': '2px',
        'overlay-padding': '8px',
      }
    },
    {
      selector: 'edge.highlighted',
      style: {
        'line-color': '#10b981',
        'target-arrow-color': '#10b981',
        'width': 3,
      }
    },
    {
      selector: 'edge.loop',
      style: { 'curve-style': 'loop' }
    },
  ];
}

function attachHandlers(directed, weighted) {
  // Tap sur un sommet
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
        // Demande à RN le poids si weighted
        postToRN('EDGE_REQUEST', { from: src, to: id });
      }
      return;
    }

    postToRN('VERTEX_TAP', { id: id });
  });

  // Tap sur une arête
  cy.on('tap', 'edge', function(evt) {
    var edge = evt.target;
    if (currentMode === 'delete') {
      var src = edge.data('source');
      var tgt = edge.data('target');
      cy.remove(edge);
      postToRN('EDGE_TAP', { from: src, to: tgt, action: 'deleted' });
      return;
    }
    postToRN('EDGE_TAP', { from: edge.data('source'), to: edge.data('target') });
  });

  // Tap sur le fond (ajout de sommet)
  cy.on('tap', function(evt) {
    if (evt.target !== cy) return;
    if (currentMode === 'addVertex') {
      var pos = evt.position;
      postToRN('CANVAS_TAP', { x: pos.x, y: pos.y });
    }
  });
}

// ── API appelée depuis RN ───────────────────────────────────────────────
function handleMessage(msg) {
  try {
    var data = JSON.parse(msg);
    switch(data.type) {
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
          var path = data.payload;
          path.forEach(function(id) { cy.getElementById(id).addClass('highlighted'); });
          for (var i = 0; i < path.length - 1; i++) {
            cy.edges('[source = "' + path[i] + '"][target = "' + path[i+1] + '"]').addClass('highlighted');
          }
        }
        break;
      case 'HIGHLIGHT_COLORING':
        if (cy) {
          var coloring = data.payload; // { vertexId: colorIndex }
          Object.keys(coloring).forEach(function(vid) {
            var node = cy.getElementById(vid);
            var colorIdx = coloring[vid] % COLOR_PALETTE.length;
            node.style('background-color', COLOR_PALETTE[colorIdx]);
            node.style('border-color', COLOR_PALETTE[colorIdx]);
          });
        }
        break;
      case 'CLEAR_HIGHLIGHT':
        cy && cy.elements().removeClass('highlighted');
        cy && cy.nodes().forEach(function(n) {
          n.style('background-color', '#1a56db');
          n.style('border-color', '#1e40af');
        });
        break;
      case 'RESET_LAYOUT':
        cy && cy.layout({ name: 'cose', animate: true, padding: 40 }).run();
        break;
    }
  } catch(e) {
    // ignore malformed messages
  }
}

// ── Pont RN → WebView ───────────────────────────────────────────────────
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

// ── Composant React Native ────────────────────────────────────────────────────

const GraphCanvas = forwardRef(function GraphCanvas(
  { onVertexTap, onEdgeTap, onCanvasTap, onEdgeRequest, style },
  ref
) {
  const webViewRef = useRef(null);

  // API exposée au parent via ref
  useImperativeHandle(ref, () => ({
    setGraph(graph) {
      send('SET_GRAPH', graph);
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
    highlightColoring(coloringMap) {
      send('HIGHLIGHT_COLORING', coloringMap);
    },
    clearHighlight() {
      send('CLEAR_HIGHLIGHT', {});
    },
    resetLayout() {
      send('RESET_LAYOUT', {});
    },
  }));

  function send(type, payload) {
    webViewRef.current?.injectJavaScript(
      `handleMessage(${JSON.stringify(JSON.stringify({ type, payload }))});true;`
    );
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
    <WebView
      ref={webViewRef}
      source={{ html: CYTOSCAPE_HTML }}
      style={[styles.webview, style]}
      originWhitelist={['*']}
      onMessage={handleMessage}
      javaScriptEnabled
      domStorageEnabled
      scrollEnabled={false}
      overScrollMode="never"
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
    />
  );
});

export default GraphCanvas;

const styles = StyleSheet.create({
  webview: { flex: 1, backgroundColor: '#f8fafc' },
});
