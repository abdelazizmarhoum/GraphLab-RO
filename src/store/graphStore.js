/**
 * store/graphStore.js
 * État global du graphe courant (Zustand).
 *
 * Utilisé par l'éditeur, les écrans d'analyse, de plus court chemin
 * et de coloration.
 */

import { create } from 'zustand';
import { createGraph, addVertex, removeVertex, addEdge, removeEdge } from '../graph/model';

const useGraphStore = create((set, get) => ({
  /** Graphe actuellement affiché/édité */
  graph: createGraph(false, false),

  /** true si des modifications non sauvegardées existent */
  isDirty: false,

  /** Nom donné au graphe courant */
  graphName: 'Nouveau graphe',

  /** ID SQLite du graphe sauvegardé (null si non encore sauvegardé) */
  savedId: null,

  // ── Actions ───────────────────────────────────────────────────────────────

  /**
   * Charge un graphe existant (depuis SQLite ou la galerie).
   * @param {GraphModel} graph
   * @param {string} name
   * @param {string|null} savedId
   */
  loadGraph(graph, name = 'Graphe', savedId = null) {
    set({ graph, graphName: name, savedId, isDirty: false });
  },

  /** Réinitialise vers un graphe vide. */
  newGraph(directed = false, weighted = false) {
    set({
      graph: createGraph(directed, weighted),
      graphName: 'Nouveau graphe',
      savedId: null,
      isDirty: false,
    });
  },

  /** Bascule orienté / non orienté. */
  setDirected(directed) {
    set((s) => ({ graph: { ...s.graph, directed }, isDirty: true }));
  },

  /** Bascule valué / non valué. */
  setWeighted(weighted) {
    set((s) => ({ graph: { ...s.graph, weighted }, isDirty: true }));
  },

  /** Ajoute un sommet. */
  addVertex(id) {
    set((s) => ({ graph: addVertex(s.graph, id), isDirty: true }));
  },

  /** Supprime un sommet et ses arêtes incidentes. */
  removeVertex(id) {
    set((s) => ({ graph: removeVertex(s.graph, id), isDirty: true }));
  },

  /** Ajoute une arête / un arc. */
  addEdge(from, to, weight = null) {
    set((s) => ({ graph: addEdge(s.graph, from, to, weight), isDirty: true }));
  },

  /** Supprime une arête / un arc (première occurrence). */
  removeEdge(from, to) {
    set((s) => ({ graph: removeEdge(s.graph, from, to), isDirty: true }));
  },

  /** Met à jour le nom du graphe. */
  setGraphName(name) {
    set({ graphName: name, isDirty: true });
  },

  /** Marque le graphe comme sauvegardé. */
  markSaved(savedId) {
    set({ savedId, isDirty: false });
  },
}));

export default useGraphStore;
