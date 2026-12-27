/**
 * screens/EditorScreen.js
 * Interactive Whiteboard Graph Editor — Modern Precision Lab styled.
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Alert,
  Share,
  Switch,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';

import GraphCanvas from '../components/GraphCanvas';
import useGraphStore from '../store/graphStore';
import useTheme from '../theme/useTheme';
import { MONO_FONT } from '../theme/tokens';
import { validateGraph } from '../graph/validate';
import { parseEdgeList } from '../graph/parser';
import { graphToEdgeList } from '../utils/exporters';
import {
  createGraph as dbCreateGraph,
  updateGraph as dbUpdateGraph,
  saveDraft,
  loadDraft,
  clearDraft,
} from '../db/graphRepository';
import {
  Banner,
  Button,
} from '../components/ui/Primitives';

const MODES = {
  VIEW:       'view',
  ADD_VERTEX: 'addVertex',
  ADD_EDGE:   'addEdge',
  DELETE:     'delete',
};

export default function EditorScreen({ navigation, route }) {
  const db = useSQLiteContext();
  const { colors, radius, typography } = useTheme();

  // Zustand
  const graph     = useGraphStore((s) => s.graph);
  const graphName = useGraphStore((s) => s.graphName);
  const savedId   = useGraphStore((s) => s.savedId);
  const isDirty   = useGraphStore((s) => s.isDirty);
  const storeLoad = useGraphStore((s) => s.loadGraph);
  const storeAddV = useGraphStore((s) => s.addVertex);
  const storeRemV = useGraphStore((s) => s.removeVertex);
  const storeAddE = useGraphStore((s) => s.addEdge);
  const storeRemE = useGraphStore((s) => s.removeEdge);
  const storeUpdE = useGraphStore((s) => s.updateEdgeWeight);
  const storeUndo = useGraphStore((s) => s.undo);
  const storeRedo = useGraphStore((s) => s.redo);
  const canUndo   = useGraphStore((s) => s.past.length > 0);
  const canRedo   = useGraphStore((s) => s.future.length > 0);
  const storeName = useGraphStore((s) => s.setGraphName);
  const storeDir  = useGraphStore((s) => s.setDirected);
  const storeWgt  = useGraphStore((s) => s.setWeighted);
  const markSaved = useGraphStore((s) => s.markSaved);

  // UI state
  const canvasRef     = useRef(null);
  const autoSaveTimer = useRef(null);
  const draftChecked  = useRef(false);
  const [mode, setMode]     = useState(MODES.VIEW);
  const [saving, setSaving] = useState(false);

  // Modals
  const [showTextInput, setShowTextInput] = useState(
    Boolean(route?.params?.openTextInput)
  );
  const [textValue, setTextValue]           = useState('');
  const [textError, setTextError]           = useState('');

  const [showVertexModal, setShowVertexModal]   = useState(false);
  const [newVertexName, setNewVertexName]       = useState('');
  const [pendingCanvasPos, setPendingCanvasPos] = useState(null);

  const [showEdgeModal, setShowEdgeModal] = useState(false);
  const [pendingEdge, setPendingEdge]     = useState(null);
  const [editingEdge, setEditingEdge]     = useState(false);
  const [edgeWeight, setEdgeWeight]       = useState('');

  const [showNameModal, setShowNameModal]     = useState(false);
  const [nameInput, setNameInput]             = useState('');
  const [showLayoutModal, setShowLayoutModal] = useState(false);

  // Auto-save draft every 5s when dirty
  const scheduleAutoSave = useCallback(() => {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(async () => {
      try {
        await saveDraft(db, {
          graphId: savedId,
          name: graphName,
          directed: graph.directed,
          weighted: graph.weighted,
          vertices: graph.vertices,
          edges: graph.edges,
        });
      } catch (err) {
        console.warn('[editor] Échec de sauvegarde du brouillon :', err.message);
      }
    }, 5000);
  }, [db, graph, graphName, savedId]);

  useEffect(() => {
    canvasRef.current?.setGraph(graph);
    if (isDirty) scheduleAutoSave();
  }, [graph, graphName, savedId, isDirty, scheduleAutoSave]);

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

  useEffect(() => {
    canvasRef.current?.setMode(mode);
  }, [mode]);

  function handleCanvasTap({ x, y }) {
    if (mode !== MODES.ADD_VERTEX) return;
    setPendingCanvasPos({ x, y });
    setNewVertexName('');
    setShowVertexModal(true);
  }

  function handleVertexTap({ id, action }) {
    if (action === 'deleted') storeRemV(id);
  }

  function handleEdgeTap({ from, to, weight, action }) {
    if (action === 'deleted') {
      storeRemE(from, to);
      return;
    }
    if (mode === MODES.VIEW && graph.weighted) {
      setPendingEdge({ from, to });
      setEditingEdge(true);
      setEdgeWeight(weight !== null && weight !== undefined ? String(weight) : '');
      setShowEdgeModal(true);
    }
  }

  function handleEdgeRequest({ from, to }) {
    setPendingEdge({ from, to });
    setEditingEdge(false);
    setEdgeWeight('');
    if (graph.weighted) {
      setShowEdgeModal(true);
    } else {
      confirmAddEdge(from, to, null);
    }
  }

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
    if (editingEdge) {
      storeUpdE(pendingEdge.from, pendingEdge.to, w);
      setShowEdgeModal(false);
      setPendingEdge(null);
      setEditingEdge(false);
      setEdgeWeight('');
    } else {
      confirmAddEdge(pendingEdge.from, pendingEdge.to, w);
    }
  }

  async function handleShareGraph() {
    try {
      const content = `# ${graphName}\n${graphToEdgeList(graph)}`;
      await Share.share({ message: content, title: graphName });
    } catch {
      // ignore cancelled share
    }
  }

  function openRenameModal() {
    setNameInput(graphName === 'Nouveau graphe' ? '' : graphName);
    setShowNameModal(true);
  }

  function handleTextImport() {
    setTextError('');
    const result = parseEdgeList(textValue);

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

  async function handleSave() {
    if (!graphName.trim() || graphName === 'Nouveau graphe') {
      setNameInput(graphName === 'Nouveau graphe' ? '' : graphName);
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
          edges: graph.edges,
        });
        markSaved(savedId);
      } else {
        const saved = await dbCreateGraph(db, {
          name,
          directed: graph.directed,
          weighted: graph.weighted,
          vertices: graph.vertices,
          edges: graph.edges,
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

  function openTextImport() {
    setTextError('');
    setShowTextInput(true);
  }

  const tools = [
    { key: MODES.VIEW,       icon: 'hand-left-outline',  title: 'Vue' },
    { key: MODES.ADD_VERTEX, icon: 'add-circle-outline', title: 'Sommet' },
    { key: MODES.ADD_EDGE,   icon: 'git-commit-outline', title: 'Arête' },
    { key: MODES.DELETE,     icon: 'trash-outline',      title: 'Suppr' },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Top Options Bar */}
      <View
        style={[
          styles.optionsBar,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <View style={styles.toggle}>
          <Text style={[styles.toggleLabel, { color: colors.textSecondary }]}>Orienté</Text>
          <Switch
            value={graph.directed}
            onValueChange={storeDir}
            trackColor={{ false: colors.surfaceMuted, true: colors.primary }}
            thumbColor="#fff"
          />
        </View>
        <View style={styles.toggle}>
          <Text style={[styles.toggleLabel, { color: colors.textSecondary }]}>Valué</Text>
          <Switch
            value={graph.weighted}
            onValueChange={storeWgt}
            trackColor={{ false: colors.surfaceMuted, true: colors.accent }}
            thumbColor="#fff"
          />
        </View>

        <TouchableOpacity
          style={[
            styles.saveBtn,
            {
              backgroundColor: isDirty ? colors.primary : colors.surfaceSubtle,
              borderColor: isDirty ? colors.primary : colors.border,
              borderRadius: radius.sm,
            },
          ]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator size="small" color={isDirty ? '#fff' : colors.primary} />
          ) : (
            <>
              <Ionicons
                name={isDirty ? 'save' : 'checkmark-done-outline'}
                size={15}
                color={isDirty ? '#fff' : colors.textSecondary}
              />
              <Text
                style={[
                  styles.saveBtnText,
                  { color: isDirty ? '#fff' : colors.textSecondary },
                ]}
              >
                {isDirty ? 'Sauver' : 'OK'}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Interactive Whiteboard Canvas */}
      <View style={styles.canvas}>
        <GraphCanvas
          ref={canvasRef}
          showControls={false}
          onCanvasTap={handleCanvasTap}
          onVertexTap={handleVertexTap}
          onEdgeTap={handleEdgeTap}
          onEdgeRequest={handleEdgeRequest}
        />

        {/* Compact Graph Counter Pill (tap to rename) */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={openRenameModal}
          style={[
            styles.canvasPill,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.pill,
            },
          ]}
        >
          <Ionicons name="pencil-outline" size={11} color={colors.primary} />
          <Text style={[styles.canvasPillText, { color: colors.textSecondary }]}>
            {graphName} · |V|={graph.vertices.length} · |E|={graph.edges.length}
          </Text>
        </TouchableOpacity>

        {/* Quick Undo / Redo / Fit / Share floating pill */}
        <View
          style={[
            styles.canvasActionsPill,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.pill,
            },
          ]}
        >
          <TouchableOpacity
            onPress={storeUndo}
            disabled={!canUndo}
            style={[styles.miniAction, !canUndo && { opacity: 0.3 }]}
          >
            <Ionicons name="arrow-undo-outline" size={15} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={storeRedo}
            disabled={!canRedo}
            style={[styles.miniAction, !canRedo && { opacity: 0.3 }]}
          >
            <Ionicons name="arrow-redo-outline" size={15} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => canvasRef.current?.fit()}
            style={styles.miniAction}
          >
            <Ionicons name="scan-outline" size={15} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleShareGraph}
            style={styles.miniAction}
          >
            <Ionicons name="share-outline" size={15} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Whiteboard Toolbar */}
      <View
        style={[
          styles.toolbar,
          { backgroundColor: colors.surface, borderTopColor: colors.border },
        ]}
      >
        {tools.map((btn) => {
          const active = mode === btn.key;
          const isDelete = btn.key === MODES.DELETE;
          const activeBg = isDelete ? colors.dangerSoft : colors.primarySoft;
          const activeColor = isDelete ? colors.danger : colors.primary;
          return (
            <TouchableOpacity
              key={btn.key}
              style={[
                styles.toolBtn,
                { borderRadius: radius.sm },
                active && { backgroundColor: activeBg },
              ]}
              onPress={() => setMode(btn.key)}
            >
              <Ionicons
                name={btn.icon}
                size={19}
                color={active ? activeColor : colors.textSecondary}
              />
              <Text
                style={[
                  styles.toolBtnLabel,
                  { color: active ? activeColor : colors.textMuted },
                  active && { fontWeight: '700' },
                ]}
              >
                {btn.title}
              </Text>
            </TouchableOpacity>
          );
        })}

        <View style={[styles.toolSep, { backgroundColor: colors.border }]} />

        <TouchableOpacity
          style={[styles.toolBtn, { borderRadius: radius.sm }]}
          onPress={() => openTextImport()}
        >
          <Ionicons name="code-slash-outline" size={19} color={colors.textSecondary} />
          <Text style={[styles.toolBtnLabel, { color: colors.textMuted }]}>Texte</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toolBtn, { borderRadius: radius.sm }]}
          onPress={() => navigation.navigate('ScanGraph')}
        >
          <Ionicons name="scan-outline" size={19} color={colors.primary} />
          <Text style={[styles.toolBtnLabel, { color: colors.primary, fontWeight: '700' }]}>Scan</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toolBtn, { borderRadius: radius.sm }]}
          onPress={() => setShowLayoutModal(true)}
        >
          <Ionicons name="grid-outline" size={19} color={colors.textSecondary} />
          <Text style={[styles.toolBtnLabel, { color: colors.textMuted }]}>Layout</Text>
        </TouchableOpacity>
      </View>

      {/* Algorithm Action Dock */}
      <View
        style={[
          styles.navBar,
          { backgroundColor: colors.surfaceSubtle, borderTopColor: colors.border },
        ]}
      >
        {[
          { route: 'Analyse',         icon: 'analytics-outline',     label: 'Analyse' },
          { route: 'PlusCourtChemin', icon: 'navigate-outline',      label: 'Chemin' },
          { route: 'Kruskal',         icon: 'git-branch-outline',    label: 'Kruskal' },
          { route: 'FordFulkerson',   icon: 'water-outline',         label: 'Flot' },
          { route: 'Coloration',      icon: 'color-palette-outline', label: 'Couleur' },
        ].map((item) => (
          <TouchableOpacity
            key={item.route}
            style={[
              styles.navBtn,
              { backgroundColor: colors.primary, borderRadius: radius.sm },
            ]}
            onPress={() => navigation.navigate(item.route)}
          >
            <Ionicons name={item.icon} size={15} color="#fff" />
            <Text style={styles.navBtnText} numberOfLines={1}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Modal: Add Vertex */}
      <Modal visible={showVertexModal} transparent animationType="fade">
        <View style={[styles.overlay, { backgroundColor: colors.backdrop }]}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[typography.h2, { color: colors.text }]}>Nouveau sommet</Text>
            <TextInput
              style={[
                styles.modalInput,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                  color: colors.text,
                  borderRadius: radius.md,
                },
              ]}
              placeholder="Nom du sommet (ex: A)"
              placeholderTextColor={colors.textMuted}
              autoFocus
              value={newVertexName}
              onChangeText={setNewVertexName}
              onSubmitEditing={confirmAddVertex}
              autoCapitalize="characters"
            />
            <View style={styles.modalRow}>
              <Button
                label="Annuler"
                variant="outline"
                onPress={() => setShowVertexModal(false)}
                style={{ flex: 1 }}
              />
              <Button
                label="Ajouter"
                icon="add"
                onPress={confirmAddVertex}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal: Edge Weight */}
      <Modal visible={showEdgeModal} transparent animationType="fade">
        <View style={[styles.overlay, { backgroundColor: colors.backdrop }]}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[typography.h2, { color: colors.text }]}>
              {editingEdge ? 'Modifier le poids' : "Poids de l'arête"}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
              {pendingEdge?.from} {graph.directed ? '→' : '—'} {pendingEdge?.to}
            </Text>
            <TextInput
              style={[
                styles.modalInput,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                  color: colors.text,
                  borderRadius: radius.md,
                },
              ]}
              placeholder="ex: 4 ou -2"
              placeholderTextColor={colors.textMuted}
              keyboardType="numeric"
              autoFocus
              value={edgeWeight}
              onChangeText={setEdgeWeight}
              onSubmitEditing={submitEdgeWeight}
            />
            <View style={styles.modalRow}>
              <Button
                label="Annuler"
                variant="outline"
                onPress={() => {
                  setShowEdgeModal(false);
                  setPendingEdge(null);
                }}
                style={{ flex: 1 }}
              />
              <Button
                label="Confirmer"
                icon="checkmark"
                onPress={submitEdgeWeight}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal: Graph Name */}
      <Modal visible={showNameModal} transparent animationType="fade">
        <View style={[styles.overlay, { backgroundColor: colors.backdrop }]}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[typography.h2, { color: colors.text }]}>Nom du graphe</Text>
            <TextInput
              style={[
                styles.modalInput,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                  color: colors.text,
                  borderRadius: radius.md,
                },
              ]}
              placeholder="ex: Graphe exercice 1"
              placeholderTextColor={colors.textMuted}
              autoFocus
              value={nameInput}
              onChangeText={setNameInput}
              onSubmitEditing={confirmName}
            />
            <View style={styles.modalRow}>
              <Button
                label="Annuler"
                variant="outline"
                onPress={() => setShowNameModal(false)}
                style={{ flex: 1 }}
              />
              <Button
                label="Sauvegarder"
                icon="save-outline"
                onPress={confirmName}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal: Layout Picker */}
      <Modal visible={showLayoutModal} transparent animationType="fade">
        <View style={[styles.overlay, { backgroundColor: colors.backdrop }]}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[typography.h2, { color: colors.text, marginBottom: 12 }]}>
              Disposition du graphe
            </Text>
            <View style={{ gap: 8 }}>
              {[
                { key: 'smart',        label: 'Intelligent (Auto)',  icon: 'sparkles-outline' },
                { key: 'circle',       label: 'Cercle',              icon: 'ellipse-outline' },
                { key: 'grid',         label: 'Grille',              icon: 'grid-outline' },
                { key: 'cose',         label: 'Force (Équilibré)',   icon: 'magnet-outline' },
                { key: 'breadthfirst', label: 'Hiérarchique (DAG)',  icon: 'git-network-outline' },
              ].map((l) => (
                <Button
                  key={l.key}
                  label={l.label}
                  icon={l.icon}
                  variant="secondary"
                  onPress={() => {
                    canvasRef.current?.resetLayout(l.key);
                    setShowLayoutModal(false);
                  }}
                />
              ))}
            </View>
            <Button
              label="Fermer"
              variant="ghost"
              onPress={() => setShowLayoutModal(false)}
              style={{ marginTop: 10 }}
            />
          </View>
        </View>
      </Modal>

      {/* Modal: Textual Import */}
      <Modal visible={showTextInput} transparent animationType="slide">
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={[styles.textModalContainer, { backgroundColor: colors.backdrop }]}>
            <View
              style={[
                styles.textModalCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={[styles.modalHandle, { backgroundColor: colors.borderStrong }]} />
              <Text style={[typography.h2, { color: colors.text, marginBottom: 6 }]}>
                Importer une liste d&apos;arêtes
              </Text>

              <Text style={[typography.caption, { color: colors.textMuted, marginBottom: 12 }]}>
                Formats : A-B  |  A-&gt;B  |  A-B:4  |  A-&gt;B:-2
              </Text>

              <TextInput
                style={[
                  styles.textArea,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                    color: colors.text,
                    borderRadius: radius.md,
                  },
                ]}
                multiline
                value={textValue}
                onChangeText={(v) => {
                  setTextValue(v);
                  setTextError('');
                }}
                placeholder={'A->B:3\nB->C:1\nA->C:7'}
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
              />

              {!!textError && (
                <Banner tone="danger" message={textError} style={{ marginBottom: 10 }} />
              )}

              <View style={styles.modalRow}>
                <Button
                  label="Annuler"
                  variant="outline"
                  onPress={() => {
                    setShowTextInput(false);
                    setTextValue('');
                    setTextError('');
                  }}
                  style={{ flex: 1 }}
                />
                <Button
                  label="Importer"
                  icon="download-outline"
                  onPress={handleTextImport}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1 },

  optionsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 14,
  },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  toggleLabel: { fontSize: 12, fontWeight: '600' },
  saveBtn: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  saveBtnText: { fontSize: 12, fontWeight: '700' },

  canvas: { flex: 1, position: 'relative' },
  canvasPill: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    opacity: 0.94,
  },
  canvasActionsPill: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 4,
    paddingVertical: 2,
    opacity: 0.94,
  },
  miniAction: {
    padding: 5,
  },
  canvasPillText: {
    fontSize: 11,
    fontWeight: '600',
    fontFamily: MONO_FONT,
  },

  toolbar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  toolBtn: {
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 5,
    minWidth: 50,
  },
  toolBtnLabel: { fontSize: 10, marginTop: 2 },
  toolSep: { width: 1, height: 28, marginHorizontal: 2 },

  navBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingVertical: 7,
    paddingHorizontal: 8,
    gap: 6,
  },
  navBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 7,
    paddingHorizontal: 3,
  },
  navBtnText: { color: '#fff', fontSize: 10, fontWeight: '700' },

  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    width: '100%',
    maxWidth: 360,
  },
  modalInput: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginTop: 12,
    marginBottom: 16,
  },
  modalRow: { flexDirection: 'row', gap: 10 },

  textModalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  textModalCard: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    padding: 20,
    paddingBottom: 26,
    maxHeight: '88%',
  },
  modalHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  importOptions: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 10,
  },
  textArea: {
    borderWidth: 1,
    padding: 12,
    fontSize: 13,
    fontFamily: MONO_FONT,
    minHeight: 140,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
});
