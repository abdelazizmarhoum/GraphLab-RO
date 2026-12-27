/**
 * components/GraphCanvas.js
 * Interactive Whiteboard graph canvas powered by Cytoscape.js in a WebView.
 *
 * Features:
 *   - Light & Dark dot-grid whiteboard background synced with app theme
 *   - Crisp Indigo/Cyan node & edge styling with pill weight badges
 *   - Curated 8-color palette for graph coloring & glowing shortest-path highlight
 *   - Queues initial graph until WebView is ready
 */

import React, {
  useRef,
  useEffect,
  forwardRef,
  useImperativeHandle,
} from 'react';
import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import useTheme from '../theme/useTheme';
import { GRAPH_COLOR_PALETTE } from '../theme/tokens';
import { CYTOSCAPE_JS } from '../assets/cytoscapeBundle';

const PALETTE_JSON = JSON.stringify(GRAPH_COLOR_PALETTE);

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

function initCy(graphData) {
  lastGraph = graphData;
  var elements = buildElements(graphData);

  if (cy) {
    cy.destroy();
  }

  var layoutName = (graphData.edges && graphData.edges.length > 0) ? 'cose' : 'circle';

  cy = cytoscape({
    container: document.getElementById('cy'),
    elements: elements,
    style: buildStyle(graphData.directed, isDark),
    layout: { name: layoutName, animate: false, padding: 44 },
    userZoomingEnabled: true,
    userPanningEnabled: true,
    boxSelectionEnabled: false,
    minZoom: 0.3,
    maxZoom: 4,
  });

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
          var p = data.payload || {};
          if (p.source) cy.getElementById(p.source).addClass('flow-source');
          if (p.sink)   cy.getElementById(p.sink).addClass('flow-sink');

          var pathMap = {};
          (p.path || []).forEach(function(arc) {
            pathMap[arc.edgeIndex + ':' + arc.type] = arc;
          });

          if (p.viewMode === 'residual') {
            (p.residualArcs || []).forEach(function(arc, idx) {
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
            (p.edges || []).forEach(function(e, idx) {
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
        if (cy) {
          var layoutName = (data.payload && data.payload.name) || 'cose';
          var opts = { name: layoutName, animate: true, padding: 44 };
          if (layoutName === 'breadthfirst') opts.directed = Boolean(lastGraph && lastGraph.directed);
          cy.layout(opts).run();
        }
        break;
      case 'FIT_VIEW':
        cy && cy.fit(undefined, 36);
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
  { onVertexTap, onEdgeTap, onCanvasTap, onEdgeRequest, style },
  ref
) {
  const { isDark, colors } = useTheme();
  const webViewRef = useRef(null);
  const loadedRef = useRef(false);
  const pendingGraphRef = useRef(null);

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
    resetLayout(name = 'cose') {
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
      style={[styles.webview, { backgroundColor: colors.canvasBg }, style]}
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
  );
});

export default GraphCanvas;

const styles = StyleSheet.create({
  webview: { flex: 1 },
});
