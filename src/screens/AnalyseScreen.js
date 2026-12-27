/**
 * screens/AnalyseScreen.js
 * Graph properties & 0/1 adjacency + weight matrices — Modern Precision Lab styled.
 */

import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { analyzeGraph, findPath } from '../algorithms/properties';
import useGraphStore from '../store/graphStore';
import useTheme from '../theme/useTheme';
import { MONO_FONT } from '../theme/tokens';
import {
  Badge,
  Card,
  SectionHeader,
} from '../components/ui/Primitives';
import VertexPicker from '../components/ui/VertexPicker';

function StatTile({ label, value, accent }) {
  const { colors, radius } = useTheme();
  return (
    <View
      style={[
        styles.statTile,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radius.md,
        },
      ]}
    >
      <Text style={[styles.statValue, { color: accent || colors.primary }]}>
        {value}
      </Text>
      <Text style={[styles.statLabel, { color: colors.textMuted }]}>{label}</Text>
    </View>
  );
}

function PropertyRow({ label, value, tone, detail, isLast = false }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.propertyRow,
        !isLast && { borderBottomWidth: 1, borderBottomColor: colors.border },
      ]}
    >
      <View style={styles.propertyTop}>
        <Text style={[styles.propertyLabel, { color: colors.text }]}>{label}</Text>
        {tone ? (
          <Badge label={String(value)} tone={tone} />
        ) : (
          <Text style={[styles.propertyValue, { color: colors.primary }]}>
            {value}
          </Text>
        )}
      </View>
      {detail ? (
        <Text style={[styles.propertyDetail, { color: colors.textSecondary }]}>
          {detail}
        </Text>
      ) : null}
    </View>
  );
}

function PathChipsRow({ label, vertices, isLast = false }) {
  const { colors, radius } = useTheme();
  return (
    <View
      style={[
        styles.propertyRow,
        !isLast && { borderBottomWidth: 1, borderBottomColor: colors.border },
      ]}
    >
      <Text style={[styles.propertyLabel, { color: colors.text, marginBottom: 8 }]}>
        {label}
      </Text>
      <View style={styles.pathChipsWrap}>
        {vertices.map((vertex, idx) => (
          <React.Fragment key={`${vertex}-${idx}`}>
            <View
              style={[
                styles.pathChip,
                {
                  backgroundColor: colors.primarySoft,
                  borderColor: colors.primaryBorder,
                  borderRadius: radius.xs,
                },
              ]}
            >
              <Text style={[styles.pathChipText, { color: colors.primary }]}>
                {vertex}
              </Text>
            </View>
            {idx < vertices.length - 1 ? (
              <Ionicons name="arrow-forward" size={13} color={colors.textMuted} />
            ) : null}
          </React.Fragment>
        ))}
      </View>
    </View>
  );
}

function MatrixGrid({ vertices, matrix, highlightNonZero = true, isWeight = false }) {
  const { colors, radius } = useTheme();
  if (vertices.length === 0) {
    return <Text style={{ color: colors.textMuted, fontSize: 13 }}>Graphe vide.</Text>;
  }
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator>
      <View
        style={[
          styles.matrixTable,
          { borderColor: colors.border, borderRadius: radius.sm },
        ]}
      >
        <View style={styles.matrixRow}>
          <Text
            style={[
              styles.matrixCell,
              styles.matrixHeader,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
                color: colors.textMuted,
              },
            ]}
          >
            #
          </Text>
          {vertices.map((vertex) => (
            <Text
              key={vertex}
              style={[
                styles.matrixCell,
                styles.matrixHeader,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                  color: colors.primary,
                },
              ]}
            >
              {vertex}
            </Text>
          ))}
        </View>
        {matrix.map((row, rowIndex) => (
          <View key={vertices[rowIndex]} style={styles.matrixRow}>
            <Text
              style={[
                styles.matrixCell,
                styles.matrixHeader,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                  color: colors.primary,
                },
              ]}
            >
              {vertices[rowIndex]}
            </Text>
            {row.map((value, columnIndex) => {
              const isActive = isWeight ? value !== null : value > 0;
              const display = isWeight ? (value === null ? '∞' : value) : value;
              return (
                <Text
                  key={`${rowIndex}-${columnIndex}`}
                  style={[
                    styles.matrixCell,
                    {
                      borderColor: colors.border,
                      color: isActive
                        ? (isWeight ? colors.accent : colors.primary)
                        : colors.textMuted,
                      backgroundColor:
                        highlightNonZero && isActive
                          ? (isWeight ? colors.accentSoft : colors.primarySoft)
                          : colors.surface,
                      fontWeight: isActive ? '700' : '400',
                    },
                  ]}
                >
                  {display}
                </Text>
              );
            })}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

export default function AnalyseScreen() {
  const graph = useGraphStore((state) => state.graph);
  const { colors, radius, typography } = useTheme();

  const [pathStart, setPathStart] = useState('');
  const [pathEnd, setPathEnd] = useState('');
  const result = useMemo(() => analyzeGraph(graph), [graph]);
  const selectedPath = useMemo(
    () => findPath(graph, pathStart.trim(), pathEnd.trim()),
    [graph, pathEnd, pathStart]
  );

  const eulerianLabel =
    result.eulerian.type === 'eulerian'
      ? 'Eulérien'
      : result.eulerian.type === 'semi-eulerian'
        ? 'Semi-eulérien'
        : 'Non eulérien';

  const eulerianTone =
    result.eulerian.type === 'eulerian'
      ? 'success'
      : result.eulerian.type === 'semi-eulerian'
        ? 'cyan'
        : 'neutral';

  const hamiltonianLabel = result.hamiltonian.hasCycle
    ? 'Circuit hamiltonien'
    : result.hamiltonian.hasPath
      ? 'Chemin hamiltonien'
      : 'Non hamiltonien';

  const hamiltonianTone = result.hamiltonian.hasCycle
    ? 'success'
    : result.hamiltonian.hasPath
      ? 'cyan'
      : 'neutral';

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header Badges */}
      <View style={styles.headerRow}>
        <Text style={[typography.h1, { color: colors.text }]}>Analyse</Text>
        <View style={styles.badgePair}>
          <Badge
            label={graph.directed ? 'Orienté' : 'Non orienté'}
            tone={graph.directed ? 'indigo' : 'neutral'}
          />
          {graph.weighted ? <Badge label="Valué" tone="cyan" /> : null}
        </View>
      </View>

      {/* KPI Strip */}
      <View style={styles.statGrid}>
        <StatTile label="Ordre |V|" value={result.order} accent={colors.primary} />
        <StatTile label="Taille |E|" value={result.size} accent={colors.accent} />
        <StatTile label="Degré max Δ(G)" value={result.degreeMaximum} accent={colors.success} />
      </View>

      {/* Degrees */}
      <SectionHeader title="Degrés des sommets" />
      <Card>
        {graph.vertices.length === 0 ? (
          <Text style={[typography.body, { color: colors.textMuted }]}>Aucun sommet.</Text>
        ) : (
          <View style={styles.chipGrid}>
            {graph.vertices.map((vertex) => {
              const deg = result.degrees[vertex];
              const degText = graph.directed
                ? `in:${deg.in} · out:${deg.out}`
                : `d=${deg}`;
              return (
                <View
                  key={vertex}
                  style={[
                    styles.degreeChip,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                      borderRadius: radius.sm,
                    },
                  ]}
                >
                  <Text style={[styles.degreeVertex, { color: colors.primary }]}>{vertex}</Text>
                  <Text style={[styles.degreeVal, { color: colors.textSecondary }]}>{degText}</Text>
                </View>
              );
            })}
          </View>
        )}
      </Card>

      {/* Properties */}
      <SectionHeader title="Propriétés structurelles" />
      <Card>
        <PropertyRow
          label="Graphe simple"
          value={result.simple ? 'Oui' : 'Non'}
          tone={result.simple ? 'success' : 'warning'}
          detail={result.justifications.simple}
        />
        <PropertyRow
          label="Multigraphe"
          value={result.multigraph ? 'Oui' : 'Non'}
          tone={result.multigraph ? 'warning' : 'neutral'}
        />
        <PropertyRow
          label={graph.directed ? 'Fortement connexe' : 'Connexe'}
          value={result.connected ? 'Oui' : 'Non'}
          tone={result.connected ? 'success' : 'danger'}
          detail={result.justifications.connected}
        />
        <PropertyRow
          label="Complet"
          value={result.complete ? 'Oui' : 'Non'}
          tone={result.complete ? 'success' : 'neutral'}
          detail={result.justifications.complete}
          isLast
        />
      </Card>

      {/* Eulerian & Hamiltonian */}
      <SectionHeader title="Parcours remarquables" />
      <Card>
        <PropertyRow
          label="Eulérien"
          value={eulerianLabel}
          tone={eulerianTone}
          detail={result.eulerian.reason}
        />
        <PropertyRow
          label="Hamiltonien"
          value={hamiltonianLabel}
          tone={hamiltonianTone}
          detail={result.hamiltonian.reason}
          isLast={!result.hamiltonian.path.length && !result.hamiltonian.cycle.length}
        />
        {result.hamiltonian.path.length > 0 && (
          <PathChipsRow
            label="Chemin hamiltonien"
            vertices={result.hamiltonian.path}
            isLast={!result.hamiltonian.cycle.length}
          />
        )}
        {result.hamiltonian.cycle.length > 0 && (
          <PathChipsRow
            label="Circuit hamiltonien"
            vertices={result.hamiltonian.cycle}
            isLast
          />
        )}
      </Card>

      {/* Cycles & Path Finder */}
      <SectionHeader title="Cycles & recherche de chemin" />
      <Card>
        <PropertyRow
          label={graph.directed ? 'Circuit' : 'Cycle'}
          value={result.hasCycle ? 'Détecté' : 'Aucun'}
          tone={result.hasCycle ? 'warning' : 'neutral'}
          detail={result.hasCycle ? undefined : result.justifications.cycle}
        />
        {result.hasCycle && result.cycle.length > 0 ? (
          <PathChipsRow
            label={graph.directed ? 'Circuit détecté' : 'Cycle détecté'}
            vertices={result.cycle}
          />
        ) : null}
        <Text style={[styles.pathLabel, { color: colors.textSecondary }]}>
          Trouver une chaîne / un chemin
        </Text>
        <VertexPicker
          label="Départ"
          vertices={graph.vertices}
          selected={pathStart}
          onSelect={setPathStart}
          style={{ marginTop: 4 }}
        />
        <VertexPicker
          label="Arrivée"
          vertices={graph.vertices}
          selected={pathEnd}
          onSelect={setPathEnd}
          tone="success"
          style={{ marginTop: 8 }}
        />
        {(pathStart && pathEnd) ? (
          <View
            style={[
              styles.pathResultBox,
              {
                backgroundColor: selectedPath.length > 0 ? colors.primarySoft : colors.surfaceSubtle,
                borderColor: selectedPath.length > 0 ? colors.primaryBorder : colors.border,
                borderRadius: radius.sm,
              },
            ]}
          >
            <Text
              style={[
                styles.pathResult,
                { color: selectedPath.length > 0 ? colors.primary : colors.textMuted },
              ]}
            >
              {selectedPath.length > 0
                ? selectedPath.join(' → ')
                : 'Aucun chemin trouvé.'}
            </Text>
          </View>
        ) : null}
      </Card>

      {/* Directed-only: Topological Sort & Strongly Connected Components */}
      {graph.directed ? (
        <>
          <SectionHeader title="Structure orientée (DAG & CFC)" />
          <Card>
            <PropertyRow
              label="Tri topologique (DAG)"
              value={result.topological.isDag ? 'DAG' : 'Cyclique'}
              tone={result.topological.isDag ? 'success' : 'warning'}
              detail={result.topological.reason}
              isLast={!result.topological.isDag && result.sccs.length === 0}
            />
            {result.topological.isDag && result.topological.order.length > 0 ? (
              <PathChipsRow
                label="Ordre topologique"
                vertices={result.topological.order}
                isLast={result.sccs.length === 0}
              />
            ) : null}
            {result.sccs.length > 0 ? (
              <View style={styles.propertyRow}>
                <View style={styles.propertyTop}>
                  <Text style={[styles.propertyLabel, { color: colors.text }]}>
                    Composantes fortement connexes
                  </Text>
                  <Badge label={`${result.sccs.length} CFC`} tone="cyan" />
                </View>
                <View style={[styles.chipGrid, { marginTop: 8 }]}>
                  {result.sccs.map((comp, idx) => (
                    <View
                      key={idx}
                      style={[
                        styles.degreeChip,
                        {
                          backgroundColor: colors.accentSoft,
                          borderColor: colors.accentBorder,
                          borderRadius: radius.sm,
                        },
                      ]}
                    >
                      <Text style={[styles.degreeVertex, { color: colors.accent }]}>
                        C{idx + 1}
                      </Text>
                      <Text style={[styles.degreeVal, { color: colors.text }]}>
                        &#123; {comp.join(', ')} &#125;
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
          </Card>
        </>
      ) : null}

      {/* Neighbors */}
      <SectionHeader title="Listes d'adjacence (voisins)" />
      <Card>
        {graph.vertices.length === 0 ? (
          <Text style={[typography.body, { color: colors.textMuted }]}>Aucun sommet.</Text>
        ) : (
          graph.vertices.map((vertex, idx) => (
            <PropertyRow
              key={vertex}
              label={vertex}
              value={result.neighbors[vertex].join(', ') || 'Aucun'}
              isLast={idx === graph.vertices.length - 1}
            />
          ))
        )}
      </Card>

      {/* Adjacency Matrix (0/1) */}
      <SectionHeader title="Matrice d'adjacence (0/1)" />
      <Card>
        <MatrixGrid
          vertices={result.matrix.vertices}
          matrix={result.matrix.matrix}
        />
      </Card>

      {/* Weight Matrix */}
      {result.weightMatrix ? (
        <>
          <SectionHeader title="Matrice des poids" />
          <Card>
            <MatrixGrid
              vertices={result.weightMatrix.vertices}
              matrix={result.weightMatrix.matrix}
              isWeight
            />
          </Card>
        </>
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
    marginBottom: 14,
  },
  badgePair: { flexDirection: 'row', gap: 6 },
  statGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 4,
  },
  statTile: {
    flex: 1,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    fontFamily: MONO_FONT,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  degreeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  degreeVertex: {
    fontSize: 13,
    fontWeight: '800',
    fontFamily: MONO_FONT,
  },
  degreeVal: {
    fontSize: 12,
    fontFamily: MONO_FONT,
  },
  propertyRow: {
    paddingVertical: 10,
  },
  propertyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  propertyLabel: { fontSize: 14, fontWeight: '600' },
  propertyValue: {
    fontSize: 13,
    fontWeight: '700',
    fontFamily: MONO_FONT,
    flexShrink: 1,
    textAlign: 'right',
  },
  propertyDetail: { fontSize: 12, lineHeight: 17, marginTop: 4 },
  pathChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  pathChip: {
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  pathChipText: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: MONO_FONT,
  },
  pathLabel: { fontSize: 12, fontWeight: '600', marginTop: 12, marginBottom: 8 },
  pathInputs: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  pathInput: {
    borderWidth: 1,
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    fontFamily: MONO_FONT,
  },
  pathResultBox: {
    borderWidth: 1,
    marginTop: 10,
    padding: 10,
  },
  pathResult: { fontSize: 13, fontWeight: '700', fontFamily: MONO_FONT },
  matrixTable: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  matrixRow: { flexDirection: 'row' },
  matrixCell: {
    borderWidth: 0.5,
    fontSize: 12,
    fontFamily: MONO_FONT,
    minWidth: 42,
    paddingHorizontal: 8,
    paddingVertical: 7,
    textAlign: 'center',
  },
  matrixHeader: {
    fontWeight: '700',
  },
});
