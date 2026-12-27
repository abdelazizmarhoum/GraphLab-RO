/**
 * store/graphStore.js
 * État global du graphe courant (Zustand) avec historique Undo / Redo.
 */

import { create } from 'zustand';
import {
  createGraph,
  addVertex,
  removeVertex,
  addEdge,
  removeEdge,
  updateEdgeWeight,
} from '../graph/model';

const MAX_HISTORY = 30;

function pushHistory(state, nextGraph) {
  const past = [...state.past, state.graph].slice(-MAX_HISTORY);
  return {
    graph: nextGraph,
    past,
    future: [],
    isDirty: true,
  };
}

const useGraphStore = create((set) => ({
  /** Graphe actuellement affiché/édité */
  graph: createGraph(false, false),

  /** Piles Undo / Redo */
  past: [],
  future: [],

  /** true si des modifications non sauvegardées existent */
  isDirty: false,

  /** Nom donné au graphe courant */
  graphName: 'Nouveau graphe',

  /** ID SQLite du graphe sauvegardé (null si non encore sauvegardé) */
  savedId: null,

  // ── Actions ───────────────────────────────────────────────────────────────

  loadGraph(graph, name = 'Graphe', savedId = null) {
    set({
      graph,
      graphName: name,
      savedId,
      isDirty: false,
      past: [],
      future: [],
    });
  },

  newGraph(directed = false, weighted = false) {
    set({
      graph: createGraph(directed, weighted),
      graphName: 'Nouveau graphe',
      savedId: null,
      isDirty: false,
      past: [],
      future: [],
    });
  },

  setDirected(directed) {
    set((s) => pushHistory(s, { ...s.graph, directed }));
  },

  setWeighted(weighted) {
    set((s) => pushHistory(s, { ...s.graph, weighted }));
  },

  addVertex(id) {
    set((s) => pushHistory(s, addVertex(s.graph, id)));
  },

  removeVertex(id) {
    set((s) => pushHistory(s, removeVertex(s.graph, id)));
  },

  addEdge(from, to, weight = null) {
    set((s) => pushHistory(s, addEdge(s.graph, from, to, weight)));
  },

  removeEdge(from, to) {
    set((s) => pushHistory(s, removeEdge(s.graph, from, to)));
  },

  updateEdgeWeight(from, to, weight) {
    set((s) => pushHistory(s, updateEdgeWeight(s.graph, from, to, weight)));
  },

  undo() {
    set((s) => {
      if (s.past.length === 0) return s;
      const previous = s.past[s.past.length - 1];
      const past = s.past.slice(0, -1);
      return {
        graph: previous,
        past,
        future: [s.graph, ...s.future].slice(0, MAX_HISTORY),
        isDirty: true,
      };
    });
  },

  redo() {
    set((s) => {
      if (s.future.length === 0) return s;
      const next = s.future[0];
      const future = s.future.slice(1);
      return {
        graph: next,
        past: [...s.past, s.graph].slice(-MAX_HISTORY),
        future,
        isDirty: true,
      };
    });
  },

  setGraphName(name) {
    set({ graphName: name, isDirty: true });
  },

  markSaved(savedId) {
    set({ savedId, isDirty: false });
  },
}));

export default useGraphStore;
