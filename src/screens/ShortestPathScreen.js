/**
 * screens/ShortestPathScreen.js
 * Dijkstra & Bellman-Ford step-by-step screen — Modern Precision Lab styled.
 *
 * Features:
 *   - Pixel-aligned cumulative table (hides "Fixé" column in Bellman-Ford, short "Vérif." label)
 *   - Full-screen expanded table modal ("Plein écran")
 *   - Dedicated negative-cycle detection banner on the Bellman-Ford verification pass
 *   - Structured Relaxation Cards with "Mises à jour" / "Tous les arcs" filter for Bellman-Ford
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  SafeAreaView,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import GraphCanvas from '../components/GraphCanvas';
import { bellmanFord } from '../algorithms/bellmanFord';
import { dijkstra } from '../algorithms/dijkstra';
import { floydWarshall, reconstructFloydPath } from '../algorithms/floydWarshall';
import { formatShortestPathReport } from '../utils/exporters';
import { exportPdfReport } from '../utils/pdfReports';
import useGraphStore from '../store/graphStore';
import useShortestPathStore from '../store/shortestPathStore';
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
import VertexPicker from '../components/ui/VertexPicker';

function shortStepLabel(traceStep) {
  if (traceStep.phase === 'negative-cycle-detection') return 'Vérif.';
  return traceStep.label || String(traceStep.iteration);
}

function formatNum(value) {
  return value === null || value === undefined ? '∞' : String(value);
}

// ── Pixel-Aligned Cumulative Table ────────────────────────────────────────────
function CumulativeTraceTable({ trace, stepIndex, vertices, algorithm, expanded = false }) {
  const { colors, radius } = useTheme();
  const visibleTrace = trace.slice(0, stepIndex + 1);
  const showFixedCol = algorithm === 'dijkstra';

  const iterW = expanded ? 62 : 50;
  const colW = expanded ? 76 : 62;
  const fixedW = expanded ? 86 : 74;

  function formatCell(traceStep, vertex) {
    if (traceStep.label === 'Init') {
      return traceStep.d[vertex] ?? '∞';
    }
    if (showFixedCol && traceStep.fixedVertices?.includes(vertex)) return '—';
    const distance = traceStep.d[vertex];
    if (distance === null || distance === undefined) return '∞';
    const predecessor = traceStep.pred[vertex];
    return predecessor ? `${distance};${predecessor}` : String(distance);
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
        {/* Header Row */}
        <View style={styles.tableRow}>
          <Text
            numberOfLines={1}
            style={[
              styles.tableCell,
              styles.tableHeader,
              {
                width: iterW,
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
              numberOfLines={1}
              style={[
                styles.tableCell,
                styles.tableHeader,
                {
                  width: colW,
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                  color: colors.primary,
                },
              ]}
            >
              d({vertex})
            </Text>
          ))}
          {showFixedCol ? (
            <Text
              numberOfLines={1}
              style={[
                styles.tableCell,
                styles.tableHeader,
                {
                  width: fixedW,
                  backgroundColor: colors.primarySoft,
                  borderColor: colors.border,
                  color: colors.primary,
                },
              ]}
            >
              Fixé
            </Text>
          ) : null}
        </View>

        {/* Data Rows */}
        {visibleTrace.map((traceStep, idx) => {
          const isCurrent = idx === visibleTrace.length - 1;
          const isDetection = traceStep.phase === 'negative-cycle-detection';
          const hasNegCycle = isDetection && traceStep.updates?.length > 0;
          const rowHighlightBg = hasNegCycle
            ? colors.dangerSoft
            : isDetection
              ? colors.successSoft
              : colors.accentSoft;

          return (
            <View key={`${traceStep.iteration}-${traceStep.phase || idx}`} style={styles.tableRow}>
              <Text
                numberOfLines={1}
                style={[
                  styles.tableCell,
                  styles.tableHeader,
                  {
                    width: iterW,
                    backgroundColor: isCurrent
                      ? (hasNegCycle ? colors.dangerSoft : colors.primarySoft)
                      : colors.surfaceSubtle,
                    borderColor: colors.border,
                    color: hasNegCycle
                      ? colors.danger
                      : isCurrent
                        ? colors.primary
                        : colors.textSecondary,
                  },
                ]}
              >
                {shortStepLabel(traceStep)}
              </Text>
              {vertices.map((vertex) => {
                const text = formatCell(traceStep, vertex);
                const isDash = text === '—';
                const isInf = text === '∞';
                return (
                  <Text
                    key={vertex}
                    numberOfLines={1}
                    style={[
                      styles.tableCell,
                      {
                        width: colW,
                        borderColor: colors.border,
                        backgroundColor: isCurrent ? rowHighlightBg : colors.surface,
                        color: isDash || isInf ? colors.textMuted : colors.text,
                        fontWeight: isCurrent && !isDash && !isInf ? '700' : '500',
                      },
                    ]}
                  >
                    {text}
                  </Text>
                );
              })}
              {showFixedCol ? (
                <Text
                  numberOfLines={1}
                  style={[
                    styles.tableCell,
                    {
                      width: fixedW,
                      borderColor: colors.border,
                      backgroundColor: isCurrent ? colors.primarySoft : colors.surface,
                      color: colors.primary,
                      fontWeight: '700',
                    },
                  ]}
                >
                  {fixedLabel(traceStep)}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

// ── Structured Relaxation Cards ───────────────────────────────────────────────
function StepCalculations({ step, algorithm, filterMode, onFilterChange, negativeCycle }) {
  const { colors, radius } = useTheme();
  if (!step) return null;

  const isInit = step.label === 'Init';
  const isDetection = step.phase === 'negative-cycle-detection';
  const relaxations = step.relaxations || [];
  const updatedCount = relaxations.filter((r) => r.updated).length;

  const visibleRelaxations =
    algorithm === 'bellman_ford' && filterMode === 'updated' && updatedCount > 0
      ? relaxations.filter((r) => r.updated)
      : relaxations;

  return (
    <View style={styles.calcSection}>
      {/* Dedicated Verification Banner for Bellman-Ford final pass */}
      {isDetection ? (
        <Banner
          tone={negativeCycle?.detected ? 'danger' : 'success'}
          title={
            negativeCycle?.detected
              ? 'Circuit négatif détecté (passe |V|)'
              : 'Aucun circuit négatif détecté (passe |V|)'
          }
          message={
            negativeCycle?.detected
              ? `${negativeCycle.vertices.join(' → ') || 'Un arc peut encore être relâché.'} — Les distances ne convergent pas.`
              : 'Aucune distance ne peut être réduite davantage : les plus courts chemins sont optimaux.'
          }
          style={{ marginBottom: 12 }}
        />
      ) : null}

      <View style={styles.calcHeader}>
        <Text style={[styles.calcTitle, { color: colors.text }]}>
          {isDetection
            ? 'Vérification des arcs'
            : isInit
              ? 'Initialisation'
              : `Calculs — Itération ${step.iteration}`}
        </Text>
        {step.selected ? (
          <Badge label={`Fixé : ${step.selected}(${step.selectedCost})`} tone="indigo" />
        ) : null}
      </View>

      {/* Filter pills for Bellman-Ford when there are multiple relaxations */}
      {algorithm === 'bellman_ford' && !isInit && relaxations.length > 0 ? (
        <View style={styles.filterRow}>
          <TouchableOpacity
            style={[
              styles.filterPill,
              {
                backgroundColor: filterMode === 'updated' ? colors.primarySoft : colors.surfaceSubtle,
                borderColor: filterMode === 'updated' ? colors.primaryBorder : colors.border,
                borderRadius: radius.pill,
              },
            ]}
            onPress={() => onFilterChange('updated')}
          >
            <Text
              style={[
                styles.filterText,
                { color: filterMode === 'updated' ? colors.primary : colors.textSecondary },
              ]}
            >
              Mises à jour ({updatedCount})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterPill,
              {
                backgroundColor: filterMode === 'all' ? colors.primarySoft : colors.surfaceSubtle,
                borderColor: filterMode === 'all' ? colors.primaryBorder : colors.border,
                borderRadius: radius.pill,
              },
            ]}
            onPress={() => onFilterChange('all')}
          >
            <Text
              style={[
                styles.filterText,
                { color: filterMode === 'all' ? colors.primary : colors.textSecondary },
              ]}
            >
              Tous les arcs ({relaxations.length})
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Init Step */}
      {isInit ? (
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
          {(step.calculations || []).map((line, i) => (
            <Text key={i} style={[styles.monoLine, { color: colors.textSecondary }]}>
              {line}
            </Text>
          ))}
        </View>
      ) : relaxations.length === 0 ? (
        <Text style={[styles.calcEmpty, { color: colors.textMuted }]}>
          Aucune relaxation à cette étape.
        </Text>
      ) : algorithm === 'bellman_ford' && filterMode === 'updated' && updatedCount === 0 ? (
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
          <Text style={[styles.calcEmpty, { color: colors.textSecondary }]}>
            Aucune distance modifiée sur cette passe ({relaxations.length} arcs vérifiés).
            Appuyez sur « Tous les arcs » pour voir le détail complet.
          </Text>
        </View>
      ) : (
        <View style={styles.relaxList}>
          {visibleRelaxations.map((r, i) => (
            <View
              key={`${r.from}-${r.to}-${i}`}
              style={[
                styles.relaxCard,
                {
                  backgroundColor: r.updated ? colors.surface : colors.surfaceSubtle,
                  borderColor: r.updated ? colors.primaryBorder : colors.border,
                  borderLeftColor: r.updated
                    ? (isDetection ? colors.danger : colors.accent)
                    : colors.borderStrong,
                  borderRadius: radius.sm,
                },
              ]}
            >
              <View style={styles.relaxTop}>
                <View style={styles.relaxLeft}>
                  <Text style={[styles.relaxTarget, { color: colors.primary }]}>
                    d({r.to})
                  </Text>
                  <Text style={[styles.relaxEdge, { color: colors.textMuted }]}>
                    via {r.from} → {r.to} (poids {r.weight})
                  </Text>
                </View>
                <Badge
                  label={
                    r.updated
                      ? (isDetection ? 'Circuit −' : `= ${r.result}`)
                      : `= ${r.result}`
                  }
                  tone={
                    r.updated
                      ? (isDetection ? 'danger' : 'success')
                      : 'neutral'
                  }
                />
              </View>

              <Text style={[styles.relaxFormula, { color: colors.textMuted }]}>
                min&#123; d({r.to}) ; d({r.from}) + d({r.from},{r.to}) &#125;
              </Text>
              <Text style={[styles.relaxValues, { color: colors.text }]}>
                min&#123; {formatNum(r.oldValue)} ; {r.baseDistance} + {r.weight} &#125; = min&#123; {formatNum(r.oldValue)} ; {r.candidate} &#125; ={' '}
                <Text style={{ color: r.updated ? colors.success : colors.textSecondary, fontWeight: '800' }}>
                  {r.result}
                </Text>
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function ShortestPathScreen() {
  const graph = useGraphStore((state) => state.graph);
  const graphName = useGraphStore((state) => state.graphName);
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
  const canvasRef = useRef(null);
  const [sourceInput, setSourceInput] = useState(storedSource);
  const [destinationInput, setDestinationInput] = useState(storedDestination);
  const [bfFilter, setBfFilter] = useState('updated');         // 'updated' | 'all'
  const [fullScreenTable, setFullScreenTable] = useState(false);
  const [showCanvas, setShowCanvas] = useState(false);
  const [floydResult, setFloydResult] = useState(null);
  const [floydStep, setFloydStep] = useState(0);
  const [floydPair, setFloydPair] = useState(null);

  const source = sourceInput.trim() || graph.vertices[0] || '';
  const destination =
    destinationInput.trim() || graph.vertices[graph.vertices.length - 1] || '';
  const currentStep = trace[stepIndex];
  const algorithmRunner = useMemo(
    () => (algorithm === 'dijkstra' ? dijkstra : bellmanFord),
    [algorithm]
  );

  // Sync collapsible live canvas when shown
  useEffect(() => {
    if (!showCanvas || !result?.ok) return undefined;
    canvasRef.current?.setGraph(graph);
    const isFinalStep = stepIndex >= Math.max(trace.length - 1, 0);
    const timer = setTimeout(() => {
      canvasRef.current?.syncShortestPath({
        source: result.source,
        destination: result.destination,
        fixed: currentStep?.fixedVertices || [],
        path: isFinalStep ? (result.path || []) : [],
      });
    }, 120);
    return () => clearTimeout(timer);
  }, [showCanvas, graph, result, currentStep, stepIndex, trace.length]);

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
    if (algorithm === 'floyd_warshall') {
      const fw = floydWarshall(graph);
      setFloydResult(fw);
      setFloydStep(0);
      setFloydPair(null);
      return;
    }
    setEndpoints(source, destination);
    const calculation = algorithmRunner(graph, source, destination);
    setResult(calculation);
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
            { value: 'dijkstra',       label: 'Dijkstra',     icon: 'flash-outline' },
            { value: 'bellman_ford',   label: 'Bellman-Ford', icon: 'git-branch-outline' },
            { value: 'floyd_warshall', label: 'Floyd',        icon: 'grid-outline' },
          ]}
        />

        {algorithm !== 'floyd_warshall' ? (
          <>
            <VertexPicker
              label="Source"
              vertices={graph.vertices}
              selected={source}
              onSelect={setSourceInput}
              style={{ marginTop: 14 }}
            />
            <VertexPicker
              label="Destination"
              vertices={graph.vertices}
              selected={destination}
              onSelect={setDestinationInput}
              tone="success"
              style={{ marginTop: 10 }}
            />
          </>
        ) : null}

        <Button
          label={algorithm === 'floyd_warshall' ? 'Calculer toutes les paires' : 'Exécuter le calcul'}
          icon="play-outline"
          size="lg"
          onPress={runAlgorithm}
          style={{ marginTop: 14 }}
        />
      </Card>

      {/* Floyd-Warshall View */}
      {algorithm === 'floyd_warshall' && floydResult ? (
        !floydResult.ok ? (
          <Banner
            tone="danger"
            title="Calcul impossible"
            message={floydResult.error?.message}
            style={{ marginTop: 12 }}
          />
        ) : (
          <>
            <SectionHeader
              title="Matrices Floyd–Warshall"
              right={
                <Badge
                  label={floydResult.trace[floydStep]?.label || 'D(0)'}
                  tone="indigo"
                />
              }
            />
            <Card>
              {floydResult.hasNegativeCycle ? (
                <Banner
                  tone="danger"
                  title="Circuit négatif détecté"
                  message={`Diagonale négative sur : ${floydResult.negativeCycleVertices.join(', ')}.`}
                  style={{ marginBottom: 10 }}
                />
              ) : null}
              <Text style={[typography.caption, { color: colors.textMuted, marginBottom: 8 }]}>
                Touchez une cellule pour reconstruire le plus court chemin entre deux sommets.
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator>
                <View style={[styles.tableWrap, { borderColor: colors.border, borderRadius: radius.sm }]}>
                  <View style={styles.tableRow}>
                    <Text style={[styles.tableCell, styles.tableHeader, { width: 46, backgroundColor: colors.surfaceSubtle, borderColor: colors.border, color: colors.textMuted }]}>
                      #
                    </Text>
                    {floydResult.vertices.map((v) => (
                      <Text key={v} style={[styles.tableCell, styles.tableHeader, { width: 52, backgroundColor: colors.surfaceSubtle, borderColor: colors.border, color: colors.primary }]}>
                        {v}
                      </Text>
                    ))}
                  </View>
                  {(floydResult.trace[floydStep]?.matrix || []).map((row, rIdx) => (
                    <View key={floydResult.vertices[rIdx]} style={styles.tableRow}>
                      <Text style={[styles.tableCell, styles.tableHeader, { width: 46, backgroundColor: colors.surfaceSubtle, borderColor: colors.border, color: colors.primary }]}>
                        {floydResult.vertices[rIdx]}
                      </Text>
                      {row.map((val, cIdx) => {
                        const updated = floydResult.trace[floydStep]?.updatedCells?.includes(`${rIdx}-${cIdx}`);
                        return (
                          <TouchableOpacity
                            key={`${rIdx}-${cIdx}`}
                            onPress={() => setFloydPair({
                              from: floydResult.vertices[rIdx],
                              to: floydResult.vertices[cIdx],
                              cost: floydResult.matrix[rIdx][cIdx],
                              path: reconstructFloydPath(
                                floydResult.next,
                                floydResult.vertices,
                                floydResult.vertices[rIdx],
                                floydResult.vertices[cIdx]
                              ),
                            })}
                          >
                            <Text
                              style={[
                                styles.tableCell,
                                {
                                  width: 52,
                                  borderColor: colors.border,
                                  backgroundColor: updated ? colors.accentSoft : colors.surface,
                                  color: val === null ? colors.textMuted : updated ? colors.accent : colors.text,
                                  fontWeight: updated ? '800' : '500',
                                },
                              ]}
                            >
                              {val === null ? '∞' : val}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ))}
                </View>
              </ScrollView>

              <View style={styles.stepPills}>
                {floydResult.trace.map((st, idx) => (
                  <TouchableOpacity
                    key={st.step}
                    style={[
                      styles.stepPill,
                      {
                        backgroundColor: idx === floydStep ? colors.primary : colors.surfaceSubtle,
                        borderColor: idx === floydStep ? colors.primary : colors.border,
                        borderRadius: radius.xs,
                      },
                    ]}
                    onPress={() => setFloydStep(idx)}
                  >
                    <Text style={[styles.stepPillText, { color: idx === floydStep ? '#fff' : colors.textSecondary }]}>
                      {st.step === 0 ? 'D(0)' : `k=${st.pivot}`}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {floydPair ? (
                <View style={[styles.sumBox, { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder, borderRadius: radius.sm }]}>
                  <Text style={[styles.sumTitle, { color: colors.primary }]}>
                    Chemin {floydPair.from} → {floydPair.to} (coût : {floydPair.cost === null ? '∞' : floydPair.cost})
                  </Text>
                  <Text style={[styles.sumText, { color: colors.text }]}>
                    {floydPair.path.length > 0 ? floydPair.path.join(' → ') : 'Aucun chemin accessible.'}
                  </Text>
                </View>
              ) : null}
            </Card>
          </>
        )
      ) : null}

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

                <View style={styles.resultActions}>
                  <Button
                    label={showCanvas ? 'Masquer graphe' : 'Voir sur le graphe'}
                    icon={showCanvas ? 'eye-off-outline' : 'eye-outline'}
                    variant="outline"
                    size="sm"
                    onPress={() => setShowCanvas((v) => !v)}
                    style={{ flex: 1 }}
                  />
                  <Button
                    label="Partager"
                    icon="share-outline"
                    variant="secondary"
                    size="sm"
                    onPress={() => Share.share({ message: formatShortestPathReport(result, graphName) })}
                  />
                  <Button
                    label="PDF"
                    icon="document-text-outline"
                    variant="secondary"
                    size="sm"
                    onPress={() => exportPdfReport({
                      graph,
                      graphName,
                      type: 'shortest_path',
                      source: result.source,
                      destination: result.destination,
                    })}
                  />
                </View>

                {showCanvas ? (
                  <View style={[styles.liveCanvasWrap, { borderColor: colors.border, borderRadius: radius.md }]}>
                    <GraphCanvas ref={canvasRef} />
                  </View>
                ) : null}
              </>
            )}
          </Card>
        </>
      ) : null}

      {/* Trace Card */}
      {trace.length > 0 ? (
        <>
          <SectionHeader
            title="Déroulement pas à pas"
            right={<Badge label={`Étape ${stepIndex + 1} / ${trace.length}`} tone="indigo" />}
          />
          <Card>
            {/* Table Header Bar with Fullscreen Action */}
            <View style={styles.traceToolbar}>
              <Text style={[typography.bodyMedium, { color: colors.text }]}>
                Tableau cumulatif
              </Text>
              <Button
                label="Plein écran"
                icon="expand-outline"
                variant="secondary"
                size="sm"
                onPress={() => setFullScreenTable(true)}
              />
            </View>

            <CumulativeTraceTable
              trace={trace}
              stepIndex={stepIndex}
              vertices={graph.vertices}
              algorithm={algorithm}
            />

            {/* Playback controls */}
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
                      {shortStepLabel(step)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Structured Relaxation Cards */}
            <StepCalculations
              step={currentStep}
              algorithm={algorithm}
              filterMode={bfFilter}
              onFilterChange={setBfFilter}
              negativeCycle={result?.negativeCycle}
            />
          </Card>
        </>
      ) : (
        <EmptyState
          icon="navigate-outline"
          title="Prêt pour le calcul"
          hint="Choisissez une source et une destination puis lancez l'algorithme pour afficher le tableau cumulatif pas à pas."
        />
      )}

      {/* Fullscreen Table Modal */}
      <Modal
        visible={fullScreenTable}
        animationType="slide"
        onRequestClose={() => setFullScreenTable(false)}
      >
        <SafeAreaView style={[styles.fsContainer, { backgroundColor: colors.bg }]}>
          <View
            style={[
              styles.fsHeader,
              { backgroundColor: colors.surface, borderBottomColor: colors.border },
            ]}
          >
            <View>
              <Text style={[typography.h2, { color: colors.text }]}>
                {algorithm === 'dijkstra' ? 'Tableau Dijkstra' : 'Tableau Bellman-Ford'}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                Étape {stepIndex + 1} / {trace.length} · Faites glisser pour explorer
              </Text>
            </View>
            <Button
              label="Fermer"
              icon="close"
              variant="secondary"
              size="sm"
              onPress={() => setFullScreenTable(false)}
            />
          </View>

          <ScrollView contentContainerStyle={styles.fsContent}>
            <CumulativeTraceTable
              trace={trace}
              stepIndex={stepIndex}
              vertices={graph.vertices}
              algorithm={algorithm}
              expanded
            />

            <View style={[styles.controls, { marginTop: 18 }]}>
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
                label="Étape suiv."
                icon="chevron-forward"
                size="sm"
                onPress={nextStep}
                disabled={stepIndex >= trace.length - 1}
                style={{ flex: 2 }}
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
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
  resultActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  liveCanvasWrap: {
    height: 220,
    marginTop: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  sumTitle: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  sumText: { fontSize: 12, fontFamily: MONO_FONT, lineHeight: 18, marginTop: 4 },
  traceToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  tableWrap: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  tableRow: { flexDirection: 'row' },
  tableCell: {
    borderWidth: 0.5,
    paddingHorizontal: 4,
    paddingVertical: 8,
    textAlign: 'center',
    fontSize: 12,
    fontFamily: MONO_FONT,
  },
  tableHeader: { fontWeight: '700' },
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
  calcSection: {
    marginTop: 16,
  },
  calcHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  calcTitle: { fontSize: 14, fontWeight: '700' },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  filterPill: {
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  filterText: {
    fontSize: 11,
    fontWeight: '700',
  },
  initBox: {
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  monoLine: {
    fontFamily: MONO_FONT,
    fontSize: 12,
    lineHeight: 18,
  },
  calcEmpty: { fontSize: 12, lineHeight: 18 },
  relaxList: {
    gap: 8,
  },
  relaxCard: {
    borderWidth: 1,
    borderLeftWidth: 3.5,
    padding: 10,
    gap: 4,
  },
  relaxTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  relaxLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  relaxTarget: {
    fontSize: 13,
    fontWeight: '800',
    fontFamily: MONO_FONT,
  },
  relaxEdge: {
    fontSize: 11,
    fontFamily: MONO_FONT,
    flexShrink: 1,
  },
  relaxFormula: {
    fontSize: 11,
    fontFamily: MONO_FONT,
  },
  relaxValues: {
    fontSize: 12,
    fontFamily: MONO_FONT,
  },
  fsContainer: { flex: 1 },
  fsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  fsContent: {
    padding: 16,
    paddingBottom: 32,
  },
});
