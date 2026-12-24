/**
 * screens/ShortestPathScreen.js
 * Dijkstra & Bellman-Ford step-by-step screen — Modern Precision Lab styled.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';

import { bellmanFord } from '../algorithms/bellmanFord';
import { dijkstra } from '../algorithms/dijkstra';
import { saveHistory } from '../db/historyRepository';
import useGraphStore from '../store/graphStore';
import useShortestPathStore from '../store/shortestPathStore';
import useAuthStore from '../store/authStore';
import useTheme from '../theme/useTheme';
import { MONO_FONT } from '../theme/tokens';
import {
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  SectionHeader,
  SegmentedControl,
} from '../components/ui/Primitives';

function CumulativeTraceTable({ trace, stepIndex, vertices }) {
  const { colors, radius } = useTheme();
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
      <View
        style={[
          styles.tableWrap,
          { borderColor: colors.border, borderRadius: radius.sm },
        ]}
      >
        <View style={styles.tableRow}>
          <Text
            style={[
              styles.tableCell,
              styles.tableHeader,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
                color: colors.textSecondary,
              },
            ]}
          >
            Itér.
          </Text>
          {vertices.map((vertex) => (
            <Text
              key={vertex}
              style={[
                styles.tableCell,
                styles.tableHeader,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                  color: colors.primary,
                },
              ]}
            >
              d({vertex})
            </Text>
          ))}
          <Text
            style={[
              styles.tableCell,
              styles.tableHeader,
              styles.fixedCol,
              {
                backgroundColor: colors.primarySoft,
                borderColor: colors.border,
                color: colors.primary,
              },
            ]}
          >
            Sommet fixé
          </Text>
        </View>

        {visibleTrace.map((traceStep, idx) => {
          const isCurrent = idx === visibleTrace.length - 1;
          return (
            <View key={`${traceStep.iteration}-${traceStep.label || idx}`} style={styles.tableRow}>
              <Text
                style={[
                  styles.tableCell,
                  styles.tableHeader,
                  {
                    backgroundColor: isCurrent ? colors.primarySoft : colors.surfaceSubtle,
                    borderColor: colors.border,
                    color: isCurrent ? colors.primary : colors.textSecondary,
                  },
                ]}
              >
                {traceStep.label || traceStep.iteration}
              </Text>
              {vertices.map((vertex) => {
                const text = formatCell(traceStep, vertex);
                const isDash = text === '—';
                const isInf = text === '∞';
                return (
                  <Text
                    key={vertex}
                    style={[
                      styles.tableCell,
                      {
                        borderColor: colors.border,
                        backgroundColor: isCurrent ? colors.accentSoft : colors.surface,
                        color: isDash || isInf ? colors.textMuted : colors.text,
                        fontWeight: isCurrent && !isDash && !isInf ? '700' : '500',
                      },
                    ]}
                  >
                    {text}
                  </Text>
                );
              })}
              <Text
                style={[
                  styles.tableCell,
                  styles.fixedCol,
                  {
                    borderColor: colors.border,
                    backgroundColor: isCurrent ? colors.primarySoft : colors.surface,
                    color: colors.primary,
                    fontWeight: '700',
                  },
                ]}
              >
                {fixedLabel(traceStep)}
              </Text>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

function StepCalculations({ step }) {
  const { colors, radius } = useTheme();
  if (!step) return null;

  const lines = step.calculations?.length > 0
    ? step.calculations
    : step.updates?.length > 0
      ? step.updates.map((u) => `• ${u}`)
      : [];

  return (
    <View
      style={[
        styles.calcBox,
        {
          backgroundColor: colors.surfaceSubtle,
          borderColor: colors.border,
          borderRadius: radius.md,
        },
      ]}
    >
      <View style={styles.calcHeader}>
        <Text style={[styles.calcTitle, { color: colors.text }]}>
          {step.phase === 'negative-cycle-detection'
            ? 'Détection de circuit négatif'
            : step.label === 'Init'
              ? 'Initialisation'
              : `Calculs — Itération ${step.iteration}`}
        </Text>
        {step.selected ? (
          <Badge label={`Fixé : ${step.selected}(${step.selectedCost})`} tone="indigo" />
        ) : null}
      </View>

      {lines.length > 0 ? (
        lines.map((line, i) => (
          <Text key={`${i}-${line}`} style={[styles.calcLine, { color: colors.textSecondary }]}>
            {line}
          </Text>
        ))
      ) : (
        <Text style={[styles.calcEmpty, { color: colors.textMuted }]}>
          Aucune relaxation à cette étape.
        </Text>
      )}
    </View>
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

  const { colors, radius, typography } = useTheme();
  const [sourceInput, setSourceInput] = useState(storedSource);
  const [destinationInput, setDestinationInput] = useState(storedDestination);

  const source = sourceInput.trim() || graph.vertices[0] || '';
  const destination =
    destinationInput.trim() || graph.vertices[graph.vertices.length - 1] || '';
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
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[typography.h1, { color: colors.text }]}>Plus court chemin</Text>
      <Text style={[typography.body, { color: colors.textSecondary, marginTop: 4 }]}>
        Dijkstra (poids ≥ 0) et Bellman-Ford (poids négatifs &amp; circuits absorbants).
      </Text>

      <Banner
        tone="info"
        message="Le graphe doit être valué. Les graphes orientés et non orientés sont acceptés."
        style={{ marginTop: 12 }}
      />

      {/* Config Card */}
      <Card style={{ marginTop: 12 }}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>Algorithme</Text>
        <SegmentedControl
          value={algorithm}
          onChange={setAlgorithm}
          options={[
            { value: 'dijkstra',     label: 'Dijkstra',     icon: 'flash-outline' },
            { value: 'bellman_ford', label: 'Bellman-Ford', icon: 'git-branch-outline' },
          ]}
        />

        <View style={styles.endpointRow}>
          <View style={styles.endpointField}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Source</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                  color: colors.text,
                  borderRadius: radius.sm,
                },
              ]}
              value={sourceInput}
              onChangeText={setSourceInput}
              placeholder={graph.vertices[0] || 'E'}
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
            />
          </View>
          <Ionicons
            name="arrow-forward"
            size={18}
            color={colors.textMuted}
            style={{ marginTop: 22 }}
          />
          <View style={styles.endpointField}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Destination</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                  color: colors.text,
                  borderRadius: radius.sm,
                },
              ]}
              value={destinationInput}
              onChangeText={setDestinationInput}
              placeholder={graph.vertices[graph.vertices.length - 1] || 'S'}
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
            />
          </View>
        </View>

        <Button
          label="Exécuter le calcul"
          icon="play-outline"
          size="lg"
          onPress={runAlgorithm}
          style={{ marginTop: 14 }}
        />
      </Card>

      {error ? (
        <Banner
          tone="danger"
          title="Calcul impossible"
          message={error.message}
          style={{ marginTop: 12 }}
        />
      ) : null}

      {/* Result Card */}
      {result ? (
        <>
          <SectionHeader title="Résultat optimal" />
          <Card>
            {result.negativeCycle?.detected ? (
              <Banner
                tone="danger"
                title="Circuit négatif détecté"
                message={`${result.negativeCycle.vertices.join(' → ') || 'Circuit accessible depuis la source.'}\n${result.negativeCycle.reason}`}
              />
            ) : (
              <>
                <View style={styles.resultTop}>
                  <Text style={[typography.bodyMedium, { color: colors.textSecondary }]}>
                    Chemin optimal
                  </Text>
                  <Badge
                    label={`Coût : ${result.cost === null ? '∞' : result.cost}`}
                    tone={result.cost !== null ? 'success' : 'neutral'}
                  />
                </View>

                {result.path.length > 0 ? (
                  <View style={styles.pathChips}>
                    {result.path.map((vertex, idx) => (
                      <React.Fragment key={`${vertex}-${idx}`}>
                        <View
                          style={[
                            styles.vertexChip,
                            {
                              backgroundColor: colors.primarySoft,
                              borderColor: colors.primaryBorder,
                              borderRadius: radius.sm,
                            },
                          ]}
                        >
                          <Text style={[styles.vertexChipText, { color: colors.primary }]}>
                            {vertex}
                          </Text>
                        </View>
                        {idx < result.path.length - 1 ? (
                          <Ionicons name="arrow-forward" size={14} color={colors.textMuted} />
                        ) : null}
                      </React.Fragment>
                    ))}
                  </View>
                ) : (
                  <Text style={[typography.body, { color: colors.textMuted, marginTop: 6 }]}>
                    Aucun chemin accessible.
                  </Text>
                )}

                {result.sum ? (
                  <View
                    style={[
                      styles.sumBox,
                      {
                        backgroundColor: colors.accentSoft,
                        borderColor: colors.accentBorder,
                        borderRadius: radius.sm,
                      },
                    ]}
                  >
                    <Text style={[styles.sumTitle, { color: colors.accent }]}>Somme</Text>
                    <Text style={[styles.sumText, { color: colors.text }]}>
                      {result.sum.formula} = {result.sum.values.join(' + ')} = {result.sum.total}
                    </Text>
                  </View>
                ) : null}
              </>
            )}
          </Card>
        </>
      ) : null}

      {/* Cumulative Trace Card */}
      {trace.length > 0 ? (
        <>
          <SectionHeader
            title="Tableau d'itérations"
            right={<Badge label={`Étape ${stepIndex + 1} / ${trace.length}`} tone="indigo" />}
          />
          <Card>
            <CumulativeTraceTable
              trace={trace}
              stepIndex={stepIndex}
              vertices={graph.vertices}
            />

            <StepCalculations step={currentStep} />

            {/* Transport controls */}
            <View style={styles.controls}>
              <Button
                icon="play-skip-back-outline"
                variant="outline"
                size="sm"
                onPress={reset}
                disabled={stepIndex === 0}
                style={styles.ctrlBtn}
              />
              <Button
                icon="chevron-back"
                variant="outline"
                size="sm"
                onPress={previousStep}
                disabled={stepIndex === 0}
                style={styles.ctrlBtn}
              />
              <Button
                label={isPlaying ? 'Pause' : 'Lecture'}
                icon={isPlaying ? 'pause' : 'play'}
                size="sm"
                onPress={togglePlayback}
                disabled={trace.length < 2}
                style={{ flex: 2 }}
              />
              <Button
                icon="chevron-forward"
                variant="outline"
                size="sm"
                onPress={nextStep}
                disabled={stepIndex >= trace.length - 1}
                style={styles.ctrlBtn}
              />
            </View>

            {/* Step jump pills */}
            <View style={styles.stepPills}>
              {trace.map((step, index) => {
                const active = index === stepIndex;
                return (
                  <TouchableOpacity
                    key={`${step.iteration}-${step.phase || 'relaxation'}`}
                    style={[
                      styles.stepPill,
                      {
                        backgroundColor: active ? colors.primary : colors.surfaceSubtle,
                        borderColor: active ? colors.primary : colors.border,
                        borderRadius: radius.xs,
                      },
                    ]}
                    onPress={() => setStep(index)}
                  >
                    <Text
                      style={[
                        styles.stepPillText,
                        { color: active ? '#fff' : colors.textSecondary },
                      ]}
                    >
                      {step.label || step.iteration}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Card>
        </>
      ) : (
        <EmptyState
          icon="navigate-outline"
          title="Prêt pour le calcul"
          hint="Choisissez une source et une destination puis lancez l'algorithme pour afficher le tableau cumulatif pas à pas."
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 36 },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  endpointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
  },
  endpointField: { flex: 1 },
  input: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 14,
    fontFamily: MONO_FONT,
  },
  resultTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pathChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  vertexChip: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  vertexChipText: {
    fontSize: 13,
    fontWeight: '800',
    fontFamily: MONO_FONT,
  },
  sumBox: {
    borderWidth: 1,
    marginTop: 12,
    padding: 10,
  },
  sumTitle: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  sumText: { fontSize: 12, fontFamily: MONO_FONT, lineHeight: 18, marginTop: 4 },
  tableWrap: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  tableRow: { flexDirection: 'row' },
  tableCell: {
    borderWidth: 0.5,
    minWidth: 56,
    paddingHorizontal: 8,
    paddingVertical: 7,
    textAlign: 'center',
    fontSize: 12,
    fontFamily: MONO_FONT,
  },
  tableHeader: { fontWeight: '700' },
  fixedCol: { minWidth: 82 },
  calcBox: {
    borderWidth: 1,
    marginTop: 12,
    padding: 12,
  },
  calcHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  calcTitle: { fontSize: 13, fontWeight: '700' },
  calcLine: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    lineHeight: 18,
    marginTop: 2,
  },
  calcEmpty: { fontSize: 12 },
  controls: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  ctrlBtn: { flex: 1 },
  stepPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  stepPill: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  stepPillText: {
    fontSize: 11,
    fontWeight: '700',
    fontFamily: MONO_FONT,
  },
});
