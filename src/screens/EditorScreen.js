/**
 * screens/EditorScreen.js
 * Éditeur de graphe — Phase 3.
 *
 * Fonctionnalités :
 *   - Éditeur visuel (Cytoscape via GraphCanvas)
 *   - Saisie textuelle (liste d'arêtes ou matrice d'adjacence)
 *   - Basculer orienté / non orienté, valué / non valué
 *   - Ajout / suppression de sommets et arêtes
 *   - Sauvegarde manuelle + auto-save (brouillon)
 *   - Navigation vers Analyse, Plus court chemin, Coloration
 */

import React, {
  useState, useRef, useEffect, useCallback,
} from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Modal, Alert, Switch, KeyboardAvoidingView,
  Platform, ActivityIndicator,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import GraphCanvas      from '../components/GraphCanvas';
import useGraphStore    from '../store/graphStore';
import { validateGraph }  from '../graph/validate';
import { parseEdgeList, parseAdjacencyMatrix } from '../graph/parser';
import {
  createGraph as dbCreateGraph,
  updateGraph  as dbUpdateGraph,
  saveDraft, loadDraft, clearDraft,
} from '../db/graphRepository';

// ── Constantes ────────────────────────────────────────────────────────────────
const MODES = {
  VIEW:       'view',
  ADD_VERTEX: 'addVertex',
  ADD_EDGE:   'addEdge',
  DELETE:     'delete',
};

export default function EditorScreen({ navigation, route }) {
  const db = useSQLiteContext();

  // Zustand
  const graph      = useGraphStore((s) => s.graph);
  const graphName  = useGraphStore((s) => s.graphName);
  const savedId    = useGraphStore((s) => s.savedId);
  const isDirty    = useGraphStore((s) => s.isDirty);
  const storeLoad  = useGraphStore((s) => s.loadGraph);
  const storeAddV  = useGraphStore((s) => s.addVertex);
  const storeRemV  = useGraphStore((s) => s.removeVertex);
  const storeAddE  = useGraphStore((s) => s.addEdge);
  const storeRemE  = useGraphStore((s) => s.removeEdge);
  const storeName  = useGraphStore((s) => s.setGraphName);
  const storeDir   = useGraphStore((s) => s.setDirected);
  const storeWgt   = useGraphStore((s) => s.setWeighted);
  const markSaved  = useGraphStore((s) => s.markSaved);

  // UI state
  const canvasRef         = useRef(null);
  const autoSaveTimer     = useRef(null);
  const draftChecked      = useRef(false);
  const [mode, setMode]   = useState(MODES.VIEW);
  const [saving, setSaving] = useState(false);

  // Modals
  const [showTextInput, setShowTextInput]   = useState(
    Boolean(route?.params?.openTextInput)
  );
  const [textMode, setTextMode]             = useState('edgeList'); // 'edgeList' | 'matrix'
  const [textValue, setTextValue]           = useState('');
  const [textError, setTextError]           = useState('');
  const [importDirected, setImportDirected] = useState(false);
  const [importWeighted, setImportWeighted] = useState(false);

  const [showVertexModal, setShowVertexModal] = useState(false);
  const [newVertexName, setNewVertexName]     = useState('');
  const [pendingCanvasPos, setPendingCanvasPos] = useState(null);

  const [showEdgeModal, setShowEdgeModal]   = useState(false);
  const [pendingEdge, setPendingEdge]       = useState(null);
  const [edgeWeight, setEdgeWeight]         = useState('');

  const [showNameModal, setShowNameModal]   = useState(false);
  const [nameInput, setNameInput]           = useState('');

  // ── Auto-save (brouillon) toutes les 5 secondes si dirty ─────────────────
  const scheduleAutoSave = useCallback(() => {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(async () => {
      try {
        await saveDraft(db, {
          graphId: savedId,
          name:    graphName,
          directed: graph.directed,
          weighted: graph.weighted,
          vertices: graph.vertices,
          edges:    graph.edges,
        });
      } catch (err) {
        console.warn('[editor] Échec de sauvegarde du brouillon :', err.message);
      }
    }, 5000);
  }, [db, graph, graphName, savedId]);

  // ── Synchronise le canvas à chaque changement du graphe ─────────────────
  useEffect(() => {
    canvasRef.current?.setGraph(graph);
    if (isDirty) scheduleAutoSave();
  }, [graph, graphName, savedId, isDirty, scheduleAutoSave]);

  // ── Restore a draft when the user starts a new editor session ────────────
  useEffect(() => {
    let active = true;

    async function restoreDraftIfRequested() {
      if (!route?.params?.restoreDraft || savedId || draftChecked.current) return;
      draftChecked.current = true;
      try {
        const draft = await loadDraft(db);
        if (!active || !draft) return;

        Alert.alert(
          'Brouillon trouvé',
          `Un brouillon du ${new Date(draft.savedAt).toLocaleString('fr-FR')} est disponible.`,
          [
            {
              text: 'Supprimer',
              style: 'destructive',
              onPress: async () => {
                await clearDraft(db);
              },
            },
            {
              text: 'Restaurer',
              onPress: () => {
                storeLoad(
                  {
                    directed: draft.directed,
                    weighted: draft.weighted,
                    vertices: draft.vertices,
                    edges: draft.edges,
                  },
                  draft.name || 'Brouillon',
                  draft.graphId
                );
              },
            },
          ]
        );
      } catch (err) {
        Alert.alert('Erreur', `Impossible de restaurer le brouillon : ${err.message}`);
      }
    }

    restoreDraftIfRequested();
    return () => {
      active = false;
    };
  }, [db, route?.params?.restoreDraft, savedId, storeLoad]);

  useEffect(() => () => {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
  }, []);

  // ── Mode canvas ───────────────────────────────────────────────────────────
  useEffect(() => {
    canvasRef.current?.setMode(mode);
  }, [mode]);

  // ── Handlers canvas ───────────────────────────────────────────────────────
  function handleCanvasTap({ x, y }) {
    if (mode !== MODES.ADD_VERTEX) return;
    setPendingCanvasPos({ x, y });
    setNewVertexName('');
    setShowVertexModal(true);
  }

  function handleVertexTap({ id, action }) {
    if (action === 'deleted') {
      storeRemV(id);
    }
  }

  function handleEdgeTap({ from, to, action }) {
    if (action === 'deleted') {
      storeRemE(from, to);
    }
  }

  function handleEdgeRequest({ from, to }) {
    setPendingEdge({ from, to });
    setEdgeWeight('');
    if (graph.weighted) {
      setShowEdgeModal(true);
    } else {
      confirmAddEdge(from, to, null);
    }
  }

  // ── Ajout de sommet ───────────────────────────────────────────────────────
  function confirmAddVertex() {
    const id = newVertexName.trim();
    if (!id) return;
    if (graph.vertices.includes(id)) {
      Alert.alert('Doublon', `Le sommet "${id}" existe déjà.`);
      return;
    }
    storeAddV(id);
    canvasRef.current?.addVertex(id, pendingCanvasPos?.x, pendingCanvasPos?.y);
    setShowVertexModal(false);
    setNewVertexName('');
  }

  // ── Ajout d'arête ─────────────────────────────────────────────────────────
  function confirmAddEdge(from, to, weight) {
    storeAddE(from, to, weight);
    canvasRef.current?.addEdge(from, to, weight);
    setShowEdgeModal(false);
    setPendingEdge(null);
    setEdgeWeight('');
  }

  function submitEdgeWeight() {
    if (!pendingEdge) return;
    const w = parseFloat(edgeWeight);
    if (isNaN(w)) {
      Alert.alert('Poids invalide', 'Entrez un nombre (peut être négatif pour Bellman-Ford).');
      return;
    }
    confirmAddEdge(pendingEdge.from, pendingEdge.to, w);
  }

  // ── Import texte ──────────────────────────────────────────────────────────
  function handleTextImport() {
    setTextError('');
    const result = textMode === 'edgeList'
      ? parseEdgeList(textValue)
      : parseAdjacencyMatrix(textValue, importDirected, importWeighted);

    if (!result.success) {
      setTextError(result.errors.join('\n'));
      return;
    }

    const { valid, errors } = validateGraph(result.graph);
    if (!valid) {
      setTextError(errors.join('\n'));
      return;
    }

    storeLoad(result.graph, graphName, savedId);
    setShowTextInput(false);
    setTextValue('');
  }

  // ── Sauvegarde ────────────────────────────────────────────────────────────
  async function handleSave() {
    if (!graphName.trim()) {
      setNameInput('');
      setShowNameModal(true);
      return;
    }
    await doSave(graphName);
  }

  async function doSave(name) {
    setSaving(true);
    try {
      if (savedId) {
        await dbUpdateGraph(db, savedId, {
          name,
          directed: graph.directed,
          weighted: graph.weighted,
          vertices: graph.vertices,
          edges:    graph.edges,
        });
        markSaved(savedId);
      } else {
        const saved = await dbCreateGraph(db, {
          name,
          directed: graph.directed,
          weighted: graph.weighted,
          vertices: graph.vertices,
          edges:    graph.edges,
        });
        storeName(name);
        markSaved(saved.id);
        await clearDraft(db);
      }
    } catch (err) {
      Alert.alert('Erreur', 'Impossible de sauvegarder : ' + err.message);
    } finally {
      setSaving(false);
    }
  }

  function confirmName() {
    const n = nameInput.trim();
    if (!n) return;
    setShowNameModal(false);
    doSave(n);
  }

  // ── Navigation ────────────────────────────────────────────────────────────
  function goToAnalysis() {
    navigation.navigate('Analyse');
  }

  function goToShortestPath() {
    navigation.navigate('PlusCourtChemin');
  }

  function goToColoring() {
    navigation.navigate('Coloration');
  }

  function openTextImport(mode = 'edgeList') {
    setTextMode(mode);
    setImportDirected(graph.directed);
    setImportWeighted(graph.weighted);
    setShowTextInput(true);
  }

  // ── Rendu ─────────────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>

      {/* ── Barre d'options (orienté / valué) ── */}
      <View style={styles.optionsBar}>
        <View style={styles.toggle}>
          <Text style={styles.toggleLabel}>Orienté</Text>
          <Switch
            value={graph.directed}
            onValueChange={storeDir}
            trackColor={{ true: '#1a56db' }}
            thumbColor="#fff"
          />
        </View>
        <View style={styles.toggle}>
          <Text style={styles.toggleLabel}>Valué</Text>
          <Switch
            value={graph.weighted}
            onValueChange={storeWgt}
            trackColor={{ true: '#1a56db' }}
            thumbColor="#fff"
          />
        </View>
        <TouchableOpacity
          style={[styles.iconBtn, isDirty && styles.iconBtnDirty]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving
            ? <ActivityIndicator size="small" color="#fff" />
            : <Text style={styles.iconBtnText}>{isDirty ? '💾*' : '💾'}</Text>}
        </TouchableOpacity>
      </View>

      {/* ── Canvas Cytoscape ── */}
      <View style={styles.canvas}>
        <GraphCanvas
          ref={canvasRef}
          onCanvasTap={handleCanvasTap}
          onVertexTap={handleVertexTap}
          onEdgeTap={handleEdgeTap}
          onEdgeRequest={handleEdgeRequest}
        />
      </View>

      {/* ── Barre d'outils d'édition ── */}
      <View style={styles.toolbar}>
        {[
          { key: MODES.VIEW,       label: '👆', title: 'Vue' },
          { key: MODES.ADD_VERTEX, label: '＋◯', title: 'Sommet' },
          { key: MODES.ADD_EDGE,   label: '＋→', title: 'Arête' },
          { key: MODES.DELETE,     label: '🗑', title: 'Suppr' },
        ].map((btn) => (
          <TouchableOpacity
            key={btn.key}
            style={[styles.toolBtn, mode === btn.key && styles.toolBtnActive]}
            onPress={() => setMode(btn.key)}
          >
            <Text style={styles.toolBtnIcon}>{btn.label}</Text>
            <Text style={[styles.toolBtnLabel, mode === btn.key && styles.toolBtnLabelActive]}>
              {btn.title}
            </Text>
          </TouchableOpacity>
        ))}

        <View style={styles.toolSep} />

        <TouchableOpacity style={styles.toolBtn} onPress={() => openTextImport()}>
          <Text style={styles.toolBtnIcon}>📝</Text>
          <Text style={styles.toolBtnLabel}>Texte</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.toolBtn} onPress={() => canvasRef.current?.resetLayout()}>
          <Text style={styles.toolBtnIcon}>⟳</Text>
          <Text style={styles.toolBtnLabel}>Layout</Text>
        </TouchableOpacity>
      </View>

      {/* ── Boutons de navigation vers les algorithmes ── */}
      <View style={styles.navBar}>
        <TouchableOpacity style={styles.navBtn} onPress={goToAnalysis}>
          <Text style={styles.navBtnText}>Analyser</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navBtn} onPress={goToShortestPath}>
          <Text style={styles.navBtnText}>+ Court Chemin</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navBtn} onPress={goToColoring}>
          <Text style={styles.navBtnText}>Coloration</Text>
        </TouchableOpacity>
      </View>

      {/* ── Modal : ajout de sommet ── */}
      <Modal visible={showVertexModal} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Nouveau sommet</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Nom du sommet (ex: A)"
              autoFocus
              value={newVertexName}
              onChangeText={setNewVertexName}
              onSubmitEditing={confirmAddVertex}
              autoCapitalize="characters"
            />
            <View style={styles.modalRow}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setShowVertexModal(false)}>
                <Text style={styles.modalCancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirm} onPress={confirmAddVertex}>
                <Text style={styles.modalConfirmText}>Ajouter</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Modal : poids de l'arête ── */}
      <Modal visible={showEdgeModal} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Poids de l&apos;arête</Text>
            <Text style={styles.modalSub}>
              {pendingEdge?.from} → {pendingEdge?.to}
            </Text>
            <TextInput
              style={styles.modalInput}
              placeholder="ex: 4 ou -2"
              keyboardType="numeric"
              autoFocus
              value={edgeWeight}
              onChangeText={setEdgeWeight}
              onSubmitEditing={submitEdgeWeight}
            />
            <View style={styles.modalRow}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => { setShowEdgeModal(false); setPendingEdge(null); }}>
                <Text style={styles.modalCancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirm} onPress={submitEdgeWeight}>
                <Text style={styles.modalConfirmText}>Confirmer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Modal : nom du graphe ── */}
      <Modal visible={showNameModal} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Nom du graphe</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="ex: Graphe exercice 1"
              autoFocus
              value={nameInput}
              onChangeText={setNameInput}
              onSubmitEditing={confirmName}
            />
            <View style={styles.modalRow}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setShowNameModal(false)}>
                <Text style={styles.modalCancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirm} onPress={confirmName}>
                <Text style={styles.modalConfirmText}>Sauvegarder</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Modal : saisie textuelle ── */}
      <Modal visible={showTextInput} transparent animationType="slide">
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.textModalContainer}>
            <View style={styles.textModalCard}>
              <Text style={styles.modalTitle}>Import textuel</Text>

              {/* Onglets liste / matrice */}
              <View style={styles.tabRow}>
                {[
                  { key: 'edgeList', label: 'Liste d\'arêtes' },
                  { key: 'matrix',   label: 'Matrice' },
                ].map((tab) => (
                  <TouchableOpacity
                    key={tab.key}
                    style={[styles.tab, textMode === tab.key && styles.tabActive]}
                    onPress={() => { setTextMode(tab.key); setTextError(''); }}
                  >
                    <Text style={[styles.tabText, textMode === tab.key && styles.tabTextActive]}>
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.hint}>
                {textMode === 'edgeList'
                  ? 'Formats : A-B  |  A->B  |  A-B:4  |  A->B:-2'
                  : 'Lignes de nombres séparés par espaces. Première ligne optionnelle = noms de sommets.'}
              </Text>

              {textMode === 'matrix' && (
                <View style={styles.importOptions}>
                  <View style={styles.toggle}>
                    <Text style={styles.toggleLabel}>Orienté</Text>
                    <Switch
                      value={importDirected}
                      onValueChange={setImportDirected}
                      trackColor={{ true: '#1a56db' }}
                      thumbColor="#fff"
                    />
                  </View>
                  <View style={styles.toggle}>
                    <Text style={styles.toggleLabel}>Valué</Text>
                    <Switch
                      value={importWeighted}
                      onValueChange={setImportWeighted}
                      trackColor={{ true: '#1a56db' }}
                      thumbColor="#fff"
                    />
                  </View>
                </View>
              )}

              <TextInput
                style={styles.textArea}
                multiline
                value={textValue}
                onChangeText={(v) => { setTextValue(v); setTextError(''); }}
                placeholder={textMode === 'edgeList'
                  ? 'A->B:3\nB->C:1\nA->C:7'
                  : 'A B C\n0 1 1\n1 0 1\n1 1 0'}
                placeholderTextColor="#9ca3af"
                autoCapitalize="none"
                autoCorrect={false}
              />

              {!!textError && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{textError}</Text>
                </View>
              )}

              <View style={styles.modalRow}>
                <TouchableOpacity
                  style={styles.modalCancel}
                  onPress={() => { setShowTextInput(false); setTextValue(''); setTextError(''); }}
                >
                  <Text style={styles.modalCancelText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.modalConfirm} onPress={handleTextImport}>
                  <Text style={styles.modalConfirmText}>Importer</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  flex:        { flex: 1 },
  container:   { flex: 1, backgroundColor: '#f0f4f8' },

  optionsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    gap: 16,
  },
  toggle:      { flexDirection: 'row', alignItems: 'center', gap: 6 },
  toggleLabel: { fontSize: 13, fontWeight: '600', color: '#374151' },
  iconBtn: {
    marginLeft: 'auto',
    backgroundColor: '#6b7280',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  iconBtnDirty: { backgroundColor: '#1a56db' },
  iconBtnText:  { fontSize: 16 },

  canvas: { flex: 1 },

  toolbar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingHorizontal: 8,
    paddingVertical: 6,
    alignItems: 'center',
  },
  toolBtn: {
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    minWidth: 48,
  },
  toolBtnActive:  { backgroundColor: '#eff6ff' },
  toolBtnIcon:    { fontSize: 18 },
  toolBtnLabel:   { fontSize: 10, color: '#6b7280', marginTop: 2 },
  toolBtnLabelActive: { color: '#1a56db', fontWeight: '700' },
  toolSep: { width: 1, height: 32, backgroundColor: '#e5e7eb', marginHorizontal: 4 },

  navBar: {
    flexDirection: 'row',
    backgroundColor: '#1a56db',
    paddingVertical: 10,
    paddingHorizontal: 8,
    gap: 8,
  },
  navBtn: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  navBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },

  // Modals
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 360,
  },
  modalTitle:       { fontSize: 17, fontWeight: '700', color: '#111827', marginBottom: 4 },
  modalSub:         { fontSize: 13, color: '#6b7280', marginBottom: 12 },
  modalInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 10,
    fontSize: 15,
    color: '#111827',
    marginBottom: 16,
    marginTop: 8,
  },
  modalRow:         { flexDirection: 'row', gap: 10 },
  modalCancel:      { flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#f3f4f6', alignItems: 'center' },
  modalCancelText:  { color: '#374151', fontWeight: '600' },
  modalConfirm:     { flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#1a56db', alignItems: 'center' },
  modalConfirmText: { color: '#fff', fontWeight: '600' },

  // Modal texte
  textModalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  textModalCard: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '85%',
  },
  tabRow:        { flexDirection: 'row', marginBottom: 12, gap: 8 },
  tab:           { flex: 1, paddingVertical: 8, borderRadius: 8, backgroundColor: '#f3f4f6', alignItems: 'center' },
  tabActive:     { backgroundColor: '#1a56db' },
  tabText:       { fontSize: 13, fontWeight: '600', color: '#6b7280' },
  tabTextActive: { color: '#fff' },
  hint:          { fontSize: 12, color: '#9ca3af', marginBottom: 8 },
  importOptions: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 8,
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    color: '#111827',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    minHeight: 140,
    textAlignVertical: 'top',
    marginBottom: 10,
  },
  errorBox:  { backgroundColor: '#fef2f2', borderRadius: 8, padding: 10, marginBottom: 10, borderWidth: 1, borderColor: '#fecaca' },
  errorText: { color: '#dc2626', fontSize: 12 },
});
