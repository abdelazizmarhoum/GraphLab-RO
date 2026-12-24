/**
 * screens/FordFulkersonScreen.js
 * Interactive step-by-step Ford–Fulkerson / Edmonds–Karp (Maximum Flow & Min-Cut).
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import GraphCanvas from '../components/GraphCanvas';
import { fordFulkerson } from '../algorithms/fordFulkerson';
import useGraphStore from '../store/graphStore';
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

export default function FordFulkersonScreen() {
  const graph = useGraphStore((state) => state.graph);
  const { colors, radius, typography } = useTheme();
  const canvasRef = useRef(null);

  const [prevGraph, setPrevGraph] = useState(graph);
  const [method, setMethod] = useState('bfs'); // 'bfs' | 'dfs'
  const [sourceInput, setSourceInput] = useState('');
  const [sinkInput, setSinkInput] = useState('');
  const [result, setResult] = useState(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [canvasView, setCanvasView] = useState('network'); // 'network' | 'residual'

  if (prevGraph !== graph) {
    setPrevGraph(graph);
    setResult(null);
    setStepIndex(0);
    setIsPlaying(false);
  }

  const source = sourceInput.trim() || graph.vertices[0] || '';
  const sink = sinkInput.trim() || graph.vertices[graph.vertices.length - 1] || '';

  const trace = result?.ok ? result.trace : [];
  const totalSteps = Math.max(trace.length - 1, 0);
  const currentStep = trace[stepIndex] || null;
  const isFinished = Boolean(result?.ok && stepIndex === totalSteps);

  // Initialize canvas layout when result is computed
  useEffect(() => {
    if (!result?.ok) return;
    canvasRef.current?.setGraph({
      directed: true,
      weighted: true,
      vertices: graph.vertices,
      edges: graph.edges,
    });
  }, [graph, result]);

  // Sync live f/c or residual graph whenever stepIndex or canvasView changes
  useEffect(() => {
    if (!result?.ok || !currentStep) return undefined;
    const timer = setTimeout(() => {
      canvasRef.current?.syncFlowStep({
        viewMode: canvasView,
        source: result.source,
        sink: result.sink,
        edges: currentStep.edgesSnapshot,
        residualArcs: currentStep.residualSnapshot,
        path: currentStep.path,
      });
    }, 80);
    return () => clearTimeout(timer);
  }, [result, currentStep, canvasView]);

  // Auto-playback interval
  useEffect(() => {
    if (!isPlaying || !result?.ok || stepIndex >= totalSteps) return undefined;
    const timer = setInterval(() => {
      setStepIndex((prev) => {
        const next = Math.min(prev + 1, totalSteps);
        if (next >= totalSteps) {
          setIsPlaying(false);
        }
        return next;
      });
    }, 1300);
    return () => clearInterval(timer);
  }, [isPlaying, result, stepIndex, totalSteps]);

  function runCalculation(selectedMethod = method) {
    const res = fordFulkerson(graph, source, sink, { method: selectedMethod });
    setResult(res);
    setStepIndex(0);
    setIsPlaying(false);
  }

  function handleMethodChange(nextMethod) {
    setMethod(nextMethod);
    if (result?.ok) {
      runCalculation(nextMethod);
    }
  }

  function goFirst() {
    setIsPlaying(false);
    setStepIndex(0);
  }

  function goPrev() {
    setIsPlaying(false);
    setStepIndex((prev) => Math.max(0, prev - 1));
  }

  function goNext() {
    setIsPlaying(false);
    setStepIndex((prev) => Math.min(totalSteps, prev + 1));
  }

  function goLast() {
    setIsPlaying(false);
    setStepIndex(totalSteps);
  }

  function togglePlay() {
    if (totalSteps === 0) return;
    if (stepIndex >= totalSteps) setStepIndex(0);
    setIsPlaying((prev) => !prev);
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <Text style={[typography.h1, { color: colors.text }]}>Flot Maximal</Text>
        <Badge
          label={method === 'bfs' ? 'Edmonds–Karp' : 'Ford–Fulkerson'}
          tone="cyan"
        />
      </View>
      <Text style={[typography.body, { color: colors.textSecondary, marginTop: 4 }]}>
        Pousse le flot pas à pas via le graphe résiduel et vérifie le théorème Flot-Max / Coupe-Min.
      </Text>

      <Banner
        tone="info"
        message="Exige un graphe orienté et valué avec des capacités positives ou nulles (c ≥ 0)."
        style={{ marginTop: 12 }}
      />

      {/* Config Card */}
      <Card style={{ marginTop: 12 }}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>Stratégie de recherche</Text>
        <SegmentedControl
          value={method}
          onChange={handleMethodChange}
          options={[
            { value: 'bfs', label: 'BFS (Edmonds–Karp)', icon: 'layers-outline' },
            { value: 'dfs', label: 'DFS (Classique)',    icon: 'git-branch-outline' },
          ]}
        />

        <View style={styles.endpointRow}>
          <View style={styles.endpointField}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Source (s)</Text>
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
              placeholder={graph.vertices[0] || 's'}
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
          <Ionicons
            name="arrow-forward"
            size={18}
            color={colors.textMuted}
            style={{ marginTop: 22 }}
          />
          <View style={styles.endpointField}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Puits (t)</Text>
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
              value={sinkInput}
              onChangeText={setSinkInput}
              placeholder={graph.vertices[graph.vertices.length - 1] || 't'}
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
        </View>

        <Button
          label="Calculer le flot maximal"
          icon="water-outline"
          size="lg"
          onPress={() => runCalculation(method)}
          style={{ marginTop: 14 }}
        />
      </Card>

      {result && !result.ok ? (
        <Banner
          tone="danger"
          title="Calcul impossible"
          message={result.error?.message}
          style={{ marginTop: 12 }}
        />
      ) : null}

      {result?.ok && currentStep ? (
        <>
          {/* Live Canvas with Network f/c vs Residual G_f Toggle */}
          <SectionHeader
            title="Visualisation en direct"
            right={
              <Badge
                label={`Flot : ${currentStep.totalFlow} / ${result.maxFlow}`}
                tone="indigo"
              />
            }
          />
          <Card padded={false} style={{ overflow: 'hidden' }}>
            <View style={[styles.canvasHeader, { borderBottomColor: colors.border }]}>
              <SegmentedControl
                value={canvasView}
                onChange={setCanvasView}
                options={[
                  { value: 'network',  label: 'Réseau (f/c)',  icon: 'git-network-outline' },
                  { value: 'residual', label: 'Résiduel (Gf)', icon: 'repeat-outline' },
                ]}
              />
            </View>
            <View style={styles.canvasWrap}>
              <GraphCanvas ref={canvasRef} />
              <View
                pointerEvents="none"
                style={[
                  styles.canvasOverlayPill,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.pill,
                  },
                ]}
              >
                <Text style={[styles.canvasPillText, { color: colors.textSecondary }]}>
                  {stepIndex === 0 ? 'Init' : `Itér. ${stepIndex}/${totalSteps}`} · Flot = {currentStep.totalFlow}
                </Text>
              </View>
            </View>
            <View style={[styles.legendBar, { borderTopColor: colors.border, backgroundColor: colors.surfaceSubtle }]}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.accent }]} />
                <Text style={[styles.legendText, { color: colors.textSecondary }]}>Chemin direct</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#F59E0B' }]} />
                <Text style={[styles.legendText, { color: colors.textSecondary }]}>↩ Arc retour</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
                <Text style={[styles.legendText, { color: colors.textSecondary }]}>Saturé</Text>
              </View>
            </View>
          </Card>

          {/* Playback & Iteration Details */}
          <SectionHeader
            title="Déroulement pas à pas"
            right={<Badge label={`Étape ${stepIndex} / ${totalSteps}`} tone="indigo" />}
          />
          <Card>
            {/* Transport Bar */}
            <View style={styles.controls}>
              <Button
                icon="play-skip-back-outline"
                variant="outline"
                size="sm"
                onPress={goFirst}
                disabled={stepIndex === 0}
                style={styles.ctrlBtn}
              />
              <Button
                icon="chevron-back"
                variant="outline"
                size="sm"
                onPress={goPrev}
                disabled={stepIndex === 0}
                style={styles.ctrlBtn}
              />
              <Button
                label={isPlaying ? 'Pause' : 'Lecture'}
                icon={isPlaying ? 'pause' : 'play'}
                size="sm"
                onPress={togglePlay}
                disabled={totalSteps === 0}
                style={{ flex: 2 }}
              />
              <Button
                icon="chevron-forward"
                variant="outline"
                size="sm"
                onPress={goNext}
                disabled={stepIndex >= totalSteps}
                style={styles.ctrlBtn}
              />
              <Button
                icon="play-skip-forward-outline"
                variant="outline"
                size="sm"
                onPress={goLast}
                disabled={stepIndex >= totalSteps}
                style={styles.ctrlBtn}
              />
            </View>

            {/* Step Jump Pills */}
            <View style={styles.stepPills}>
              {trace.map((step, idx) => {
                const active = idx === stepIndex;
                return (
                  <TouchableOpacity
                    key={step.iteration}
                    style={[
                      styles.stepPill,
                      {
                        backgroundColor: active
                          ? colors.primary
                          : step.usesBackwardEdge
                            ? colors.warningSoft
                            : colors.surfaceSubtle,
                        borderColor: active
                          ? colors.primary
                          : step.usesBackwardEdge
                            ? colors.warningBorder
                            : colors.border,
                        borderRadius: radius.xs,
                      },
                    ]}
                    onPress={() => {
                      setIsPlaying(false);
                      setStepIndex(idx);
                    }}
                  >
                    <Text
                      style={[
                        styles.stepPillText,
                        {
                          color: active
                            ? '#fff'
                            : step.usesBackwardEdge
                              ? colors.warning
                              : colors.textSecondary,
                        },
                      ]}
                    >
                      {step.label === 'Init' ? 'Init' : `#${step.label}${step.usesBackwardEdge ? ' ↩' : ''}`}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Current Step Details */}
            {stepIndex === 0 ? (
              <View
                style={[
                  styles.initBox,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                    borderRadius: radius.md,
                  },
                ]}
              >
                <Text style={[typography.bodyMedium, { color: colors.text }]}>
                  Initialisation (f = 0 sur tous les arcs)
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
                  {totalSteps > 0
                    ? `Appuyez sur « Suivant » ou « Lecture » pour parcourir les ${totalSteps} chemin(s) augmentant(s).`
                    : 'Aucun chemin augmentant disponible entre la source et le puits.'}
                </Text>
              </View>
            ) : (
              <View style={styles.stepDetails}>
                {/* Augmenting Path */}
                <View style={styles.subHeader}>
                  <Text style={[styles.subTitle, { color: colors.text }]}>
                    Chemin augmentant #{currentStep.iteration}
                  </Text>
                  {currentStep.usesBackwardEdge ? (
                    <Badge label="↩ Utilise un arc retour" tone="warning" />
                  ) : null}
                </View>

                <View style={styles.pathChips}>
                  {currentStep.path.map((arc, idx) => (
                    <React.Fragment key={`${arc.edgeIndex}-${idx}`}>
                      {idx === 0 ? (
                        <View
                          style={[
                            styles.vertexChip,
                            {
                              backgroundColor: colors.primarySoft,
                              borderColor: colors.primaryBorder,
                              borderRadius: radius.xs,
                            },
                          ]}
                        >
                          <Text style={[styles.vertexChipText, { color: colors.primary }]}>
                            {arc.from}
                          </Text>
                        </View>
                      ) : null}
                      <View style={styles.arrowBadge}>
                        <Ionicons
                          name={arc.type === 'backward' ? 'return-down-back-outline' : 'arrow-forward'}
                          size={14}
                          color={arc.type === 'backward' ? colors.warning : colors.accent}
                        />
                      </View>
                      <View
                        style={[
                          styles.vertexChip,
                          {
                            backgroundColor:
                              arc.type === 'backward' ? colors.warningSoft : colors.primarySoft,
                            borderColor:
                              arc.type === 'backward' ? colors.warningBorder : colors.primaryBorder,
                            borderRadius: radius.xs,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.vertexChipText,
                            { color: arc.type === 'backward' ? colors.warning : colors.primary },
                          ]}
                        >
                          {arc.to}
                        </Text>
                      </View>
                    </React.Fragment>
                  ))}
                </View>

                {/* Bottleneck Formula */}
                <View
                  style={[
                    styles.bottleneckBox,
                    {
                      backgroundColor: colors.accentSoft,
                      borderColor: colors.accentBorder,
                      borderRadius: radius.sm,
                    },
                  ]}
                >
                  <Text style={[styles.bottleneckTitle, { color: colors.accent }]}>
                    Goulot d&apos;étranglement
                  </Text>
                  <Text style={[styles.bottleneckText, { color: colors.text }]}>
                    {currentStep.bottleneckFormula}
                  </Text>
                </View>

                {/* Edge Updates */}
                <Text style={[styles.subTitle, { color: colors.text, marginTop: 12, marginBottom: 6 }]}>
                  Mises à jour du flot
                </Text>
                <View style={styles.updateList}>
                  {currentStep.updates.map((u, idx) => {
                    const isBack = u.type === 'backward';
                    return (
                      <View
                        key={`${u.edgeIndex}-${idx}`}
                        style={[
                          styles.updateCard,
                          {
                            backgroundColor: isBack ? colors.warningSoft : colors.surfaceSubtle,
                            borderColor: isBack ? colors.warningBorder : colors.border,
                            borderLeftColor: isBack ? colors.warning : colors.success,
                            borderRadius: radius.sm,
                          },
                        ]}
                      >
                        <View style={styles.updateTop}>
                          <Text style={[styles.updateEdge, { color: colors.text }]}>
                            {u.from} → {u.to}
                          </Text>
                          <Badge
                            label={isBack ? `−${u.delta} (Retour)` : `+${u.delta}`}
                            tone={isBack ? 'warning' : 'success'}
                          />
                        </View>
                        <Text style={[styles.updateCalc, { color: colors.textSecondary }]}>
                          f({u.from},{u.to}) : {u.oldFlow} {isBack ? '−' : '+'} {u.delta} ={' '}
                          <Text style={{ color: colors.text, fontWeight: '800' }}>
                            {u.newFlow} / {u.capacity}
                          </Text>
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}
          </Card>

          {/* Final Max-Flow & Min-Cut Summary */}
          {isFinished ? (
            <>
              <SectionHeader
                title="Résultat final & Coupe minimale"
                right={<Badge label={`Flot max = ${result.maxFlow}`} tone="success" />}
              />
              <Card>
                <View style={styles.summaryRow}>
                  <Text style={[typography.bodyMedium, { color: colors.text }]}>
                    Conservation du flot
                  </Text>
                  <Badge
                    label={result.conservation.valid ? 'Vérifiée' : 'Erreur'}
                    tone={result.conservation.valid ? 'success' : 'danger'}
                  />
                </View>

                <View style={[styles.cutSection, { borderTopColor: colors.border }]}>
                  <Text style={[typography.bodyMedium, { color: colors.text, marginBottom: 6 }]}>
                    Coupe minimale (Théorème Flot-Max / Coupe-Min)
                  </Text>
                  <Text style={[styles.monoLine, { color: colors.textSecondary }]}>
                    S = &#123; {result.minCut.S.join(', ')} &#125;
                  </Text>
                  <Text style={[styles.monoLine, { color: colors.textSecondary }]}>
                    T = &#123; {result.minCut.T.join(', ')} &#125;
                  </Text>

                  {result.minCut.cutEdges.length > 0 ? (
                    <View style={styles.cutChips}>
                      {result.minCut.cutEdges.map((e, i) => (
                        <View
                          key={`${e.from}-${e.to}-${i}`}
                          style={[
                            styles.cutChip,
                            {
                              backgroundColor: colors.primarySoft,
                              borderColor: colors.primaryBorder,
                              borderRadius: radius.xs,
                            },
                          ]}
                        >
                          <Text style={[styles.cutChipText, { color: colors.primary }]}>
                            {e.from} → {e.to} ({e.capacity})
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null}

                  <View
                    style={[
                      styles.bottleneckBox,
                      {
                        backgroundColor: colors.successSoft,
                        borderColor: colors.successBorder,
                        borderRadius: radius.sm,
                        marginTop: 10,
                      },
                    ]}
                  >
                    <Text style={[styles.bottleneckTitle, { color: colors.success }]}>
                      Capacité de la coupe minimale
                    </Text>
                    <Text style={[styles.bottleneckText, { color: colors.text }]}>
                      {result.minCut.cutEdges.length > 0
                        ? `${result.minCut.cutEdges.map((e) => e.capacity).join(' + ')} = ${result.minCut.cutCapacity}`
                        : '0'}
                    </Text>
                  </View>
                </View>
              </Card>
            </>
          ) : null}
        </>
      ) : !result ? (
        <EmptyState
          icon="water-outline"
          title="Prêt pour le flot maximal"
          hint="Choisissez la source (s), le puits (t) et lancez le calcul pour observer les chemins augmentants et le graphe résiduel pas à pas."
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 36 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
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
  canvasHeader: {
    padding: 10,
    borderBottomWidth: 1,
  },
  canvasWrap: {
    height: 255,
    position: 'relative',
  },
  canvasOverlayPill: {
    position: 'absolute',
    top: 10,
    left: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    opacity: 0.94,
  },
  canvasPillText: {
    fontSize: 11,
    fontWeight: '700',
    fontFamily: MONO_FONT,
  },
  legendBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderTopWidth: 1,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, fontWeight: '600' },
  controls: {
    flexDirection: 'row',
    gap: 6,
  },
  ctrlBtn: { flex: 1, paddingHorizontal: 4 },
  stepPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  stepPill: {
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  stepPillText: {
    fontSize: 11,
    fontWeight: '700',
    fontFamily: MONO_FONT,
  },
  initBox: {
    borderWidth: 1,
    padding: 12,
    marginTop: 14,
  },
  stepDetails: {
    marginTop: 14,
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  subTitle: { fontSize: 13, fontWeight: '700' },
  pathChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 5,
  },
  vertexChip: {
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  vertexChipText: {
    fontSize: 12,
    fontWeight: '800',
    fontFamily: MONO_FONT,
  },
  arrowBadge: {
    paddingHorizontal: 2,
  },
  bottleneckBox: {
    borderWidth: 1,
    marginTop: 10,
    padding: 10,
  },
  bottleneckTitle: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  bottleneckText: {
    fontSize: 12,
    fontFamily: MONO_FONT,
    marginTop: 4,
    fontWeight: '700',
  },
  updateList: { gap: 8 },
  updateCard: {
    borderWidth: 1,
    borderLeftWidth: 3.5,
    padding: 10,
    gap: 4,
  },
  updateTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  updateEdge: {
    fontSize: 13,
    fontWeight: '800',
    fontFamily: MONO_FONT,
  },
  updateCalc: {
    fontSize: 12,
    fontFamily: MONO_FONT,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cutSection: {
    borderTopWidth: 1,
    marginTop: 12,
    paddingTop: 12,
  },
  monoLine: {
    fontFamily: MONO_FONT,
    fontSize: 12,
    lineHeight: 19,
  },
  cutChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  cutChip: {
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  cutChipText: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: MONO_FONT,
  },
});
