/**
 * Dijkstra / Bellman-Ford screen — Phase 5.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { bellmanFord } from '../algorithms/bellmanFord';
import { dijkstra } from '../algorithms/dijkstra';
import { saveHistory } from '../db/historyRepository';
import useGraphStore from '../store/graphStore';
import useShortestPathStore from '../store/shortestPathStore';
import useAuthStore from '../store/authStore';

function ActionButton({ label, onPress, disabled }) {
  return (
    <TouchableOpacity
      style={[styles.actionButton, disabled && styles.disabledButton]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text style={styles.actionButtonText}>{label}</Text>
    </TouchableOpacity>
  );
}

function StepTable({ step, vertices }) {
  if (!step) return null;
  return (
    <View style={styles.stepCard}>
      <Text style={styles.stepTitle}>
        {step.phase === 'negative-cycle-detection'
          ? 'Passage de détection des circuits négatifs'
          : `Itération ${step.iteration}`}
      </Text>
      {step.selected ? (
        <Text style={styles.stepSelected}>Sommet sélectionné : {step.selected}</Text>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator>
        <View>
          <View style={styles.tableRow}>
            <Text style={[styles.tableCell, styles.tableHeader]}> </Text>
            {vertices.map((vertex) => (
              <Text key={vertex} style={[styles.tableCell, styles.tableHeader]}>
                {vertex}
              </Text>
            ))}
            <Text style={[styles.tableCell, styles.tableHeader]}>Sommet fixé</Text>
          </View>
        </View>
      </ScrollView>
      <Text style={styles.updatesTitle}>Calculs</Text>
      {step.calculations?.length > 0 ? step.calculations.map((calculation) => (
        <Text key={calculation} style={styles.updateText}>{calculation}</Text>
      )) : step.updates?.length > 0 ? step.updates.map((update) => (
        <Text key={update} style={styles.updateText}>• {update}</Text>
      )) : <Text style={styles.muted}>Aucune relaxation.</Text>}
    </View>
  );
}

function CumulativeTraceTable({ trace, stepIndex, vertices }) {
  const visibleTrace = trace.slice(0, stepIndex + 1);
  function formatCell(traceStep, vertex) {
    if (traceStep.label === 'Init') {
      return traceStep.d[vertex] ?? '∞';
    }
    if (traceStep.fixedVertices?.includes(vertex)) return '—';
    const distance = traceStep.d[vertex];
    if (distance === null || distance === undefined) return '∞';
    const predecessor = traceStep.pred[vertex];
    return predecessor ? `${distance} ;${predecessor}` : String(distance);
  }
  function fixedLabel(traceStep) {
    if (!traceStep.selected) {
      return traceStep.fixedVertices?.[0]
        ? `${traceStep.fixedVertices[0]}(0)`
        : '—';
    }
    return `${traceStep.selected}(${traceStep.selectedCost})`;
  }
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator>
      <View>
        <View style={styles.tableRow}>
          <Text style={[styles.tableCell, styles.tableHeader]}>Itér.</Text>
          {vertices.map((vertex) => (
            <Text key={vertex} style={[styles.tableCell, styles.tableHeader]}>
              d({vertex})
            </Text>
          ))}
          <Text style={[styles.tableCell, styles.tableHeader]}>Sommet fixé</Text>
        </View>
        {visibleTrace.map((traceStep) => (
          <View key={traceStep.iteration} style={styles.tableRow}>
            <Text style={[styles.tableCell, styles.tableHeader]}>
              {traceStep.label || traceStep.iteration}
            </Text>
            {vertices.map((vertex) => (
              <Text key={vertex} style={styles.tableCell}>
                {formatCell(traceStep, vertex)}
              </Text>
            ))}
            <Text style={styles.tableCell}>{fixedLabel(traceStep)}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

export default function ShortestPathScreen() {
  const db = useSQLiteContext();
  const graph = useGraphStore((state) => state.graph);
  const graphId = useGraphStore((state) => state.savedId);
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const algorithm = useShortestPathStore((state) => state.algorithm);
  const storedSource = useShortestPathStore((state) => state.source);
  const storedDestination = useShortestPathStore((state) => state.destination);
  const trace = useShortestPathStore((state) => state.trace);
  const stepIndex = useShortestPathStore((state) => state.stepIndex);
  const isPlaying = useShortestPathStore((state) => state.isPlaying);
  const result = useShortestPathStore((state) => state.result);
  const error = useShortestPathStore((state) => state.error);
  const setAlgorithm = useShortestPathStore((state) => state.setAlgorithm);
  const setEndpoints = useShortestPathStore((state) => state.setEndpoints);
  const setResult = useShortestPathStore((state) => state.setResult);
  const nextStep = useShortestPathStore((state) => state.nextStep);
  const previousStep = useShortestPathStore((state) => state.previousStep);
  const setStep = useShortestPathStore((state) => state.setStep);
  const setPlaying = useShortestPathStore((state) => state.setPlaying);
  const reset = useShortestPathStore((state) => state.reset);

  const [sourceInput, setSourceInput] = useState(storedSource);
  const [destinationInput, setDestinationInput] = useState(storedDestination);
  const source = sourceInput.trim() || graph.vertices[0] || '';
  const destination = destinationInput.trim()
    || graph.vertices[graph.vertices.length - 1]
    || '';
  const currentStep = trace[stepIndex];
  const algorithmRunner = useMemo(
    () => (algorithm === 'dijkstra' ? dijkstra : bellmanFord),
    [algorithm]
  );

  useEffect(() => {
    if (isPlaying && trace.length > 0 && stepIndex < trace.length - 1) {
      const timer = setInterval(() => {
        const state = useShortestPathStore.getState();
        if (state.stepIndex >= state.trace.length - 1) {
          state.setPlaying(false);
        } else {
          state.nextStep();
        }
      }, 1200);
      return () => clearInterval(timer);
    }
    return undefined;
  }, [isPlaying, stepIndex, trace.length]);

  function runAlgorithm() {
    setEndpoints(source, destination);
    const calculation = algorithmRunner(graph, source, destination);
    setResult(calculation);

    if (!calculation.ok) return;

    saveHistory(db, {
      graphId,
      userId,
      graph,
      type: algorithm,
      params: { source, destination },
      result: calculation,
      trace: calculation.trace,
    }).catch((saveError) => {
      Alert.alert(
        'Historique indisponible',
        `Le calcul est disponible, mais son enregistrement a échoué : ${saveError.message}`
      );
    });
  }

  function togglePlayback() {
    if (trace.length < 2) return;
    if (stepIndex >= trace.length - 1) reset();
    setPlaying(!isPlaying);
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>Plus court chemin</Text>
      <Text style={styles.subtitle}>
        Dijkstra pour les poids non négatifs, Bellman-Ford pour les poids négatifs.
      </Text>

      <View style={styles.warning}>
        <Text style={styles.warningText}>
          Le graphe doit être valué. Les graphes orientés et non orientés sont acceptés.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Algorithme</Text>
        <View style={styles.segmented}>
          <TouchableOpacity
            style={[styles.segment, algorithm === 'dijkstra' && styles.segmentActive]}
            onPress={() => setAlgorithm('dijkstra')}
          >
            <Text style={styles.segmentText}>Dijkstra</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segment, algorithm === 'bellman_ford' && styles.segmentActive]}
            onPress={() => setAlgorithm('bellman_ford')}
          >
            <Text style={styles.segmentText}>Bellman-Ford</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.endpointRow}>
          <View style={styles.endpointField}>
            <Text style={styles.label}>Source</Text>
            <TextInput
              style={styles.input}
              value={sourceInput}
              onChangeText={setSourceInput}
              placeholder={graph.vertices[0] || 'A'}
              autoCapitalize="characters"
            />
          </View>
          <View style={styles.endpointField}>
            <Text style={styles.label}>Destination</Text>
            <TextInput
              style={styles.input}
              value={destinationInput}
              onChangeText={setDestinationInput}
              placeholder={graph.vertices[graph.vertices.length - 1] || 'B'}
              autoCapitalize="characters"
            />
          </View>
        </View>

        <TouchableOpacity style={styles.runButton} onPress={runAlgorithm}>
          <Text style={styles.runButtonText}>Exécuter le calcul</Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorTitle}>Calcul impossible</Text>
          <Text style={styles.errorText}>{error.message}</Text>
        </View>
      ) : null}

      {result ? (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Résultat final</Text>
          {result.negativeCycle?.detected ? (
            <View style={styles.errorCard}>
              <Text style={styles.errorTitle}>Circuit négatif détecté</Text>
              <Text style={styles.errorText}>
                {result.negativeCycle.vertices.join(' → ') || 'Circuit accessible depuis la source.'}
              </Text>
              <Text style={styles.errorText}>{result.negativeCycle.reason}</Text>
            </View>
          ) : (
            <>
              <Text style={styles.resultPath}>
                {result.path.length > 0
                  ? result.path.join(' → ')
                  : 'Aucun chemin accessible.'}
              </Text>
              <Text style={styles.resultCost}>
                Coût : {result.cost === null ? '∞' : result.cost}
              </Text>
              {result.sum ? (
                <View style={styles.sumCard}>
                  <Text style={styles.sumTitle}>Somme</Text>
                  <Text style={styles.sumText}>
                    {result.sum.formula} = {result.sum.values.join(' + ')} =
                    {' '}{result.sum.total}
                  </Text>
                </View>
              ) : null}
            </>
          )}
        </View>
      ) : null}

      {trace.length > 0 ? (
        <View style={styles.card}>
          <View style={styles.traceHeader}>
            <Text style={styles.sectionTitle}>Tableau d&apos;itérations</Text>
            <Text style={styles.stepCounter}>
              {stepIndex + 1} / {trace.length}
            </Text>
          </View>
          <CumulativeTraceTable
            trace={trace}
            stepIndex={stepIndex}
            vertices={graph.vertices}
          />
          <StepTable step={currentStep} vertices={graph.vertices} />
          <View style={styles.controls}>
            <ActionButton label="⏮" onPress={reset} disabled={stepIndex === 0} />
            <ActionButton label="‹" onPress={previousStep} disabled={stepIndex === 0} />
            <ActionButton
              label={isPlaying ? 'Pause' : 'Lecture'}
              onPress={togglePlayback}
              disabled={trace.length < 2}
            />
            <ActionButton
              label="›"
              onPress={nextStep}
              disabled={stepIndex >= trace.length - 1}
            />
          </View>
          <View style={styles.stepButtons}>
            {trace.map((step, index) => (
              <TouchableOpacity
                key={`${step.iteration}-${step.phase || 'relaxation'}`}
                style={[styles.stepButton, index === stepIndex && styles.stepButtonActive]}
                onPress={() => setStep(index)}
              >
                <Text style={styles.stepButtonText}>{step.iteration}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ) : (
        <View style={styles.emptyCard}>
          <ActivityIndicator size="small" color="#9ca3af" />
          <Text style={styles.muted}>Lancez un calcul pour afficher les itérations.</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4f8' },
  content: { padding: 16, paddingBottom: 32 },
  title: { color: '#111827', fontSize: 21, fontWeight: '700' },
  subtitle: { color: '#6b7280', fontSize: 13, lineHeight: 18, marginTop: 4 },
  warning: {
    backgroundColor: '#fff7ed',
    borderColor: '#fed7aa',
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 12,
    padding: 10,
  },
  warningText: { color: '#9a3412', fontSize: 12 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    elevation: 1,
    marginTop: 12,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  label: { color: '#4b5563', fontSize: 13, fontWeight: '600', marginBottom: 6 },
  segmented: { flexDirection: 'row', gap: 8 },
  segment: {
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    flex: 1,
    padding: 10,
  },
  segmentActive: { backgroundColor: '#dbeafe' },
  segmentText: { color: '#1e40af', fontSize: 13, fontWeight: '700' },
  endpointRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  endpointField: { flex: 1 },
  input: {
    borderColor: '#d1d5db',
    borderRadius: 8,
    borderWidth: 1,
    color: '#111827',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  runButton: {
    alignItems: 'center',
    backgroundColor: '#1a56db',
    borderRadius: 8,
    marginTop: 14,
    padding: 12,
  },
  runButtonText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  errorCard: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 12,
    padding: 12,
  },
  errorTitle: { color: '#991b1b', fontSize: 14, fontWeight: '700' },
  errorText: { color: '#991b1b', fontSize: 13, lineHeight: 18, marginTop: 4 },
  sectionTitle: { color: '#1a56db', fontSize: 15, fontWeight: '700' },
  resultPath: { color: '#111827', fontSize: 16, fontWeight: '700', marginTop: 8 },
  resultCost: { color: '#4b5563', fontSize: 14, marginTop: 4 },
  sumCard: {
    backgroundColor: '#eff6ff',
    borderRadius: 8,
    marginTop: 10,
    padding: 10,
  },
  sumTitle: { color: '#1e40af', fontSize: 12, fontWeight: '700' },
  sumText: { color: '#1e3a8a', fontSize: 12, lineHeight: 18, marginTop: 4 },
  traceHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  stepCounter: { color: '#6b7280', fontSize: 12 },
  stepCard: { marginTop: 10 },
  stepTitle: { color: '#111827', fontSize: 14, fontWeight: '700' },
  stepSelected: { color: '#4b5563', fontSize: 12, marginTop: 3 },
  tableRow: { flexDirection: 'row' },
  tableCell: {
    borderColor: '#dbe3ef',
    borderWidth: 1,
    color: '#111827',
    minWidth: 54,
    paddingHorizontal: 8,
    paddingVertical: 7,
    textAlign: 'center',
  },
  tableHeader: { backgroundColor: '#eff6ff', color: '#1e40af', fontWeight: '700' },
  updatesTitle: { color: '#4b5563', fontSize: 12, fontWeight: '700', marginTop: 10 },
  updateText: { color: '#374151', fontSize: 12, lineHeight: 18, marginTop: 2 },
  controls: { flexDirection: 'row', gap: 8, marginTop: 12 },
  actionButton: {
    alignItems: 'center',
    backgroundColor: '#1a56db',
    borderRadius: 8,
    flex: 1,
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  disabledButton: { backgroundColor: '#d1d5db' },
  actionButtonText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  stepButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  stepButton: { backgroundColor: '#f3f4f6', borderRadius: 6, padding: 8 },
  stepButtonActive: { backgroundColor: '#bfdbfe' },
  stepButtonText: { color: '#1e40af', fontSize: 12, fontWeight: '700' },
  emptyCard: { alignItems: 'center', gap: 8, marginTop: 24 },
  muted: { color: '#9ca3af', fontSize: 13 },
});
