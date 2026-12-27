/**
 * screens/KruskalScreen.js
 * Interactive step-by-step Kruskal's Minimum Spanning Tree (ACM / MST).
 *
 * Starts with vertices only (no edges), lists all edges sorted from smallest to largest,
 * and builds the MST live on the canvas as the user steps through each edge
 * (First / Prev / Play-Pause / Next / Last + quick step jump pills).
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import GraphCanvas from '../components/GraphCanvas';
import { kruskal } from '../algorithms/kruskal';
import { prim } from '../algorithms/prim';
import useGraphStore from '../store/graphStore';
import useTheme from '../theme/useTheme';
import { MONO_FONT } from '../theme/tokens';
import { formatMstReport } from '../utils/exporters';
import { exportPdfReport } from '../utils/pdfReports';
import {
  Badge,
  Banner,
  Button,
  Card,
  SectionHeader,
  SegmentedControl,
} from '../components/ui/Primitives';
import VertexPicker from '../components/ui/VertexPicker';

export default function KruskalScreen() {
  const graph = useGraphStore((state) => state.graph);
  const graphName = useGraphStore((state) => state.graphName);
  const { colors, radius, typography } = useTheme();
  const canvasRef = useRef(null);

  const [mstAlgo, setMstAlgo] = useState('kruskal'); // 'kruskal' | 'prim'
  const [primStart, setPrimStart] = useState('');
  const effectiveStart = primStart && graph.vertices.includes(primStart)
    ? primStart
    : (graph.vertices[0] || '');

  const result = useMemo(
    () => (mstAlgo === 'prim' ? prim(graph, effectiveStart) : kruskal(graph)),
    [graph, mstAlgo, effectiveStart]
  );
  const totalSteps = result.ok ? result.trace.length : 0;

  // stepIndex: 0 = Init (vertices only, 0 edges), 1..totalSteps = after evaluating trace[stepIndex - 1]
  const [prevKey, setPrevKey] = useState(`${mstAlgo}-${effectiveStart}`);
  const [prevGraph, setPrevGraph] = useState(graph);
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const currentKey = `${mstAlgo}-${effectiveStart}`;
  if (prevGraph !== graph || prevKey !== currentKey) {
    setPrevGraph(graph);
    setPrevKey(currentKey);
    setStepIndex(0);
    setIsPlaying(false);
  }

  // Initialize canvas with vertices only whenever the graph changes
  useEffect(() => {
    if (result.ok) {
      canvasRef.current?.setGraph({
        directed: false,
        weighted: true,
        vertices: graph.vertices,
        edges: [],
      });
    }
  }, [graph, result.ok]);

  // Compute edges accepted so far & active step item
  const currentTraceItem = stepIndex > 0 ? result.trace[stepIndex - 1] : null;
  const acceptedSoFar = useMemo(() => {
    if (!result.ok || stepIndex === 0) return [];
    return result.trace
      .slice(0, stepIndex)
      .filter((t) => t.decision === 'accepted')
      .map((t) => ({ from: t.from, to: t.to, weight: t.weight }));
  }, [result, stepIndex]);

  const runningWeight = currentTraceItem ? currentTraceItem.runningWeight : 0;
  const isFinished = result.ok && stepIndex === totalSteps;

  // Sync the canvas edges whenever stepIndex changes
  useEffect(() => {
    if (!result.ok) return;
    const currentAccepted =
      currentTraceItem?.decision === 'accepted'
        ? {
            from: currentTraceItem.from,
            to: currentTraceItem.to,
            weight: currentTraceItem.weight,
          }
        : null;
    const currentRejected =
      currentTraceItem?.decision === 'rejected'
        ? {
            from: currentTraceItem.from,
            to: currentTraceItem.to,
            weight: currentTraceItem.weight,
          }
        : null;

    const timer = setTimeout(() => {
      canvasRef.current?.syncMstStep(acceptedSoFar, currentAccepted, currentRejected);
    }, 60);
    return () => clearTimeout(timer);
  }, [result.ok, acceptedSoFar, currentTraceItem]);

  // Auto-playback interval
  useEffect(() => {
    if (!isPlaying || !result.ok || stepIndex >= totalSteps) return undefined;
    const timer = setInterval(() => {
      setStepIndex((prev) => {
        const next = Math.min(prev + 1, totalSteps);
        if (next >= totalSteps) {
          setIsPlaying(false);
        }
        return next;
      });
    }, 1100);
    return () => clearInterval(timer);
  }, [isPlaying, result.ok, stepIndex, totalSteps]);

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
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <Text style={[typography.h1, { color: colors.text }]}>
          {mstAlgo === 'prim' ? 'Prim (ACM)' : 'Kruskal (ACM)'}
        </Text>
        <Badge
          label={
            result.ok
              ? `Étape ${stepIndex} / ${totalSteps}`
              : 'Arbre Couvrant'
          }
          tone="indigo"
        />
      </View>
      <Text style={[typography.body, { color: colors.textSecondary, marginTop: 4 }]}>
        {mstAlgo === 'prim'
          ? 'Fait croître l’arbre depuis un sommet de départ en choisissant l’arête frontière la plus légère.'
          : 'Construisez l’arbre couvrant minimal arête par arête, du plus petit poids au plus grand.'}
      </Text>

      <Card style={{ marginTop: 12 }}>
        <SegmentedControl
          value={mstAlgo}
          onChange={setMstAlgo}
          options={[
            { value: 'kruskal', label: 'Kruskal (Arêtes)', icon: 'swap-vertical-outline' },
            { value: 'prim',    label: 'Prim (Sommets)',   icon: 'git-merge-outline' },
          ]}
        />
        {mstAlgo === 'prim' && graph.vertices.length > 0 ? (
          <VertexPicker
            label="Sommet de départ (Prim)"
            vertices={graph.vertices}
            selected={effectiveStart}
            onSelect={setPrimStart}
            style={{ marginTop: 12 }}
          />
        ) : null}
      </Card>

      {!result.ok ? (
        <Banner
          tone="danger"
          title="Calcul impossible"
          message={result.error?.message}
          style={{ marginTop: 14 }}
        />
      ) : (
        <>
          {/* Live Interactive Whiteboard Canvas */}
          <View
            style={[
              styles.canvasWrap,
              {
                borderColor: colors.border,
                borderRadius: radius.lg,
              },
            ]}
          >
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
                Arêtes : {acceptedSoFar.length}/{result.targetEdges} · Poids : {runningWeight}
              </Text>
            </View>
          </View>

          {/* Current Step Feedback + Transport Controls */}
          <Card style={{ marginTop: 12 }}>
            {stepIndex === 0 ? (
              <View
                style={[
                  styles.currentStepBox,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                    borderLeftColor: colors.primary,
                    borderRadius: radius.sm,
                  },
                ]}
              >
                <View style={styles.stepTop}>
                  <Text style={[styles.stepEdge, { color: colors.text }]}>
                    État initial (Init)
                  </Text>
                  <Badge label="0 arête" tone="neutral" />
                </View>
                <Text style={[styles.stepReason, { color: colors.textSecondary }]}>
                  Seuls les {graph.vertices.length} sommets sont présents. Appuyez sur « Suivant » pour tester la plus petite arête.
                </Text>
              </View>
            ) : currentTraceItem ? (
              <View
                style={[
                  styles.currentStepBox,
                  {
                    backgroundColor:
                      currentTraceItem.decision === 'accepted'
                        ? colors.successSoft
                        : colors.dangerSoft,
                    borderColor:
                      currentTraceItem.decision === 'accepted'
                        ? colors.successBorder
                        : colors.dangerBorder,
                    borderLeftColor:
                      currentTraceItem.decision === 'accepted'
                        ? colors.success
                        : colors.danger,
                    borderRadius: radius.sm,
                  },
                ]}
              >
                <View style={styles.stepTop}>
                  <View style={styles.stepLeft}>
                    <Text style={[styles.stepNum, { color: colors.textSecondary }]}>
                      #{currentTraceItem.step}
                    </Text>
                    <Text style={[styles.stepEdge, { color: colors.text }]}>
                      {currentTraceItem.from} — {currentTraceItem.to}
                    </Text>
                    <Badge label={`w = ${currentTraceItem.weight}`} tone="cyan" />
                  </View>
                  <Badge
                    label={
                      currentTraceItem.decision === 'accepted'
                        ? 'Ajoutée'
                        : 'Rejetée'
                    }
                    tone={
                      currentTraceItem.decision === 'accepted'
                        ? 'success'
                        : 'danger'
                    }
                  />
                </View>
                <Text style={[styles.stepReason, { color: colors.text }]}>
                  {currentTraceItem.reason}
                </Text>
              </View>
            ) : null}

            {/* Transport Controls: First | Prev | Play/Pause | Next | Last */}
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

            {/* Quick Step Jump Pills */}
            <View style={styles.stepPills}>
              <TouchableOpacity
                style={[
                  styles.stepPill,
                  {
                    backgroundColor: stepIndex === 0 ? colors.primary : colors.surfaceSubtle,
                    borderColor: stepIndex === 0 ? colors.primary : colors.border,
                    borderRadius: radius.xs,
                  },
                ]}
                onPress={goFirst}
              >
                <Text
                  style={[
                    styles.stepPillText,
                    { color: stepIndex === 0 ? '#fff' : colors.textSecondary },
                  ]}
                >
                  Init
                </Text>
              </TouchableOpacity>
              {result.trace.map((item, idx) => {
                const targetIdx = idx + 1;
                const active = stepIndex === targetIdx;
                const done = targetIdx < stepIndex;
                return (
                  <TouchableOpacity
                    key={item.step}
                    style={[
                      styles.stepPill,
                      {
                        backgroundColor: active
                          ? colors.primary
                          : done
                            ? (item.decision === 'accepted' ? colors.successSoft : colors.dangerSoft)
                            : colors.surfaceSubtle,
                        borderColor: active
                          ? colors.primary
                          : done
                            ? (item.decision === 'accepted' ? colors.successBorder : colors.dangerBorder)
                            : colors.border,
                        borderRadius: radius.xs,
                      },
                    ]}
                    onPress={() => {
                      setIsPlaying(false);
                      setStepIndex(targetIdx);
                    }}
                  >
                    <Text
                      style={[
                        styles.stepPillText,
                        {
                          color: active
                            ? '#fff'
                            : done
                              ? (item.decision === 'accepted' ? colors.success : colors.danger)
                              : colors.textSecondary,
                        },
                      ]}
                    >
                      #{item.step}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Card>

          {/* Final Summary Card (shown once complete) */}
          {isFinished ? (
            <>
              <SectionHeader
                title={result.isConnected ? 'Arbre couvrant minimal terminé' : 'Forêt couvrante minimale'}
                right={<Badge label={`Poids total : ${result.totalWeight}`} tone="success" />}
              />
              <Card>
                {!result.isConnected ? (
                  <Banner
                    tone="warning"
                    title="Graphe non connexe"
                    message={`Forêt couvrante obtenue (${result.componentsCount} composantes connexes).`}
                    style={{ marginBottom: 10 }}
                  />
                ) : null}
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
                    <Text style={[styles.sumTitle, { color: colors.accent }]}>Somme finale</Text>
                    <Text style={[styles.sumText, { color: colors.text }]}>
                      {result.sum.formula} = {result.sum.values.join(' + ')} = {result.sum.total}
                    </Text>
                  </View>
                ) : null}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                  <Button
                    label="Partager"
                    icon="share-outline"
                    variant="secondary"
                    size="sm"
                    onPress={() => Share.share({ message: formatMstReport(result, graphName) })}
                    style={{ flex: 1 }}
                  />
                  <Button
                    label="PDF"
                    icon="document-text-outline"
                    variant="secondary"
                    size="sm"
                    onPress={() => exportPdfReport({ graph, graphName, type: 'mst' })}
                    style={{ flex: 1 }}
                  />
                </View>
              </Card>
            </>
          ) : null}

          {/* Sorted Edges Queue (Smallest -> Largest) */}
          <SectionHeader
            title="Arêtes triées (du plus petit au plus grand)"
            right={<Badge label={`${totalSteps} arêtes`} tone="neutral" />}
          />
          <Card>
            <View style={styles.stepList}>
              {result.trace.map((item, idx) => {
                const targetIdx = idx + 1;
                const isEvaluated = targetIdx <= stepIndex;
                const isCurrent = targetIdx === stepIndex;
                const accepted = item.decision === 'accepted';

                let borderColor = colors.border;
                let leftColor = colors.borderStrong;
                let bgColor = colors.surfaceSubtle;

                if (isCurrent) {
                  borderColor = accepted ? colors.success : colors.danger;
                  leftColor = accepted ? colors.success : colors.danger;
                  bgColor = accepted ? colors.successSoft : colors.dangerSoft;
                } else if (isEvaluated) {
                  borderColor = accepted ? colors.successBorder : colors.border;
                  leftColor = accepted ? colors.success : colors.danger;
                  bgColor = colors.surface;
                }

                return (
                  <TouchableOpacity
                    key={`${item.step}-${item.from}-${item.to}`}
                    activeOpacity={0.78}
                    onPress={() => {
                      setIsPlaying(false);
                      setStepIndex(targetIdx);
                    }}
                    style={[
                      styles.stepCard,
                      {
                        backgroundColor: bgColor,
                        borderColor,
                        borderLeftColor: leftColor,
                        borderRadius: radius.sm,
                        opacity: isEvaluated ? 1 : 0.65,
                      },
                    ]}
                  >
                    <View style={styles.stepTop}>
                      <View style={styles.stepLeft}>
                        <Text style={[styles.stepNum, { color: colors.textMuted }]}>
                          #{item.step}
                        </Text>
                        <Text style={[styles.stepEdge, { color: colors.text }]}>
                          {item.from} — {item.to}
                        </Text>
                        <Badge label={`w = ${item.weight}`} tone="cyan" />
                      </View>
                      {isEvaluated ? (
                        <Badge
                          label={accepted ? 'Ajoutée' : 'Rejetée'}
                          tone={accepted ? 'success' : 'danger'}
                        />
                      ) : (
                        <Badge label="En attente" tone="neutral" />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Card>
        </>
      )}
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
  canvasWrap: {
    height: 260,
    marginTop: 14,
    overflow: 'hidden',
    borderWidth: 1,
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
  currentStepBox: {
    borderWidth: 1,
    borderLeftWidth: 3.5,
    padding: 12,
    gap: 6,
  },
  controls: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 12,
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
  sumBox: {
    borderWidth: 1,
    padding: 10,
  },
  sumTitle: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  sumText: {
    fontSize: 12,
    fontFamily: MONO_FONT,
    lineHeight: 18,
    marginTop: 4,
  },
  stepList: {
    gap: 8,
  },
  stepCard: {
    borderWidth: 1,
    borderLeftWidth: 3.5,
    padding: 10,
  },
  stepTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stepLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  stepNum: {
    fontSize: 11,
    fontWeight: '700',
    fontFamily: MONO_FONT,
  },
  stepEdge: {
    fontSize: 13,
    fontWeight: '800',
    fontFamily: MONO_FONT,
  },
  stepReason: {
    fontSize: 12,
    lineHeight: 17,
  },
});
