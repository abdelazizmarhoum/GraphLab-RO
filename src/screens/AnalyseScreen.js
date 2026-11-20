/**
 * Analyse des propriétés du graphe et matrice d'adjacence — Phase 4.
 */

import React, { useEffect, useMemo } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { analyzeGraph, findPath } from '../algorithms/properties';
import { saveHistory } from '../db/historyRepository';
import useGraphStore from '../store/graphStore';
import useAuthStore from '../store/authStore';

function PropertyRow({ label, value, detail }) {
  return (
    <View style={styles.propertyRow}>
      <Text style={styles.propertyLabel}>{label}</Text>
      <View style={styles.propertyValueContainer}>
        <Text style={styles.propertyValue}>{value}</Text>
        {detail ? <Text style={styles.propertyDetail}>{detail}</Text> : null}
      </View>
    </View>
  );
}

function Section({ title, children }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function formatDegrees(graph, degrees) {
  return graph.vertices.map((vertex) => {
    const degree = degrees[vertex];
    if (graph.directed) {
      return `${vertex} : entrant ${degree.in} · sortant ${degree.out}`;
    }
    return `${vertex} : ${degree}`;
  }).join('\n');
}

export default function AnalyseScreen() {
  const db = useSQLiteContext();
  const graph = useGraphStore((state) => state.graph);
  const savedId = useGraphStore((state) => state.savedId);
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const [pathStart, setPathStart] = React.useState('');
  const [pathEnd, setPathEnd] = React.useState('');
  const result = useMemo(() => analyzeGraph(graph), [graph]);
  const selectedPath = useMemo(
    () => findPath(graph, pathStart.trim(), pathEnd.trim()),
    [graph, pathEnd, pathStart]
  );

  useEffect(() => {
    let active = true;

    async function persistAnalysis() {
      try {
        await saveHistory(db, {
          graphId: savedId,
          userId,
          graph,
          type: 'analyze',
          result,
        });
      } catch (error) {
        if (active) {
          Alert.alert(
            'Historique indisponible',
            `L'analyse est disponible, mais son enregistrement a échoué : ${error.message}`
          );
        }
      }
    }

    persistAnalysis();
    return () => {
      active = false;
    };
  }, [db, graph, result, savedId, userId]);

  const eulerianLabel = result.eulerian.type === 'eulerian'
    ? 'Eulérien'
    : result.eulerian.type === 'semi-eulerian'
      ? 'Semi-eulérien'
      : 'Non eulérien';

  const hamiltonianLabel = result.hamiltonian.hasCycle
    ? 'Circuit hamiltonien'
    : result.hamiltonian.hasPath
      ? 'Chemin hamiltonien'
      : 'Non hamiltonien';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.summary}>
        <Text style={styles.title}>Analyse du graphe</Text>
        <Text style={styles.subtitle}>
          {graph.directed ? 'Orienté' : 'Non orienté'} · {graph.weighted ? 'Valué' : 'Non valué'}
        </Text>
      </View>

      <Section title="Résumé">
        <PropertyRow label="Ordre |V|" value={result.order} />
        <PropertyRow label="Taille |E|" value={result.size} />
        <PropertyRow
          label="Degré maximal Δ(G)"
          value={result.degreeMaximum}
          detail={formatDegrees(graph, result.degrees)}
        />
      </Section>

      <Section title="Propriétés">
        <PropertyRow
          label="Graphe simple"
          value={result.simple ? 'Oui' : 'Non'}
          detail={result.justifications.simple}
        />
        <PropertyRow
          label="Multigraphe"
          value={result.multigraph ? 'Oui' : 'Non'}
        />
        <PropertyRow
          label={graph.directed ? 'Fortement connexe' : 'Connexe'}
          value={result.connected ? 'Oui' : 'Non'}
          detail={result.justifications.connected}
        />
        <PropertyRow
          label="Complet"
          value={result.complete ? 'Oui' : 'Non'}
          detail={result.justifications.complete}
        />
      </Section>

      <Section title="Voisins">
        {graph.vertices.length === 0 ? (
          <Text style={styles.muted}>Aucun sommet.</Text>
        ) : (
          graph.vertices.map((vertex) => (
            <PropertyRow
              key={vertex}
              label={vertex}
              value={result.neighbors[vertex].join(', ') || 'Aucun'}
            />
          ))
        )}
      </Section>

      <Section title="Cycles et chemins">
        <PropertyRow
          label={graph.directed ? 'Circuit' : 'Cycle'}
          value={result.hasCycle ? 'Trouvé' : 'Non trouvé'}
          detail={result.justifications.cycle}
        />
        <Text style={styles.pathLabel}>Rechercher un chemin</Text>
        <View style={styles.pathInputs}>
          <TextInput
            style={styles.pathInput}
            value={pathStart}
            onChangeText={setPathStart}
            placeholder="Départ"
            autoCapitalize="characters"
          />
          <Text style={styles.pathArrow}>→</Text>
          <TextInput
            style={styles.pathInput}
            value={pathEnd}
            onChangeText={setPathEnd}
            placeholder="Arrivée"
            autoCapitalize="characters"
          />
        </View>
        {(pathStart || pathEnd) && (
          <Text style={styles.pathResult}>
            {selectedPath.length > 0
              ? selectedPath.join(' → ')
              : 'Aucun chemin trouvé.'}
          </Text>
        )}
      </Section>

      <Section title="Eulérien">
        <PropertyRow
          label="Classification"
          value={eulerianLabel}
          detail={result.eulerian.reason}
        />
      </Section>

      <Section title="Hamiltonien">
        <PropertyRow
          label="Classification"
          value={hamiltonianLabel}
          detail={result.hamiltonian.reason}
        />
        {result.hamiltonian.path.length > 0 && (
          <PropertyRow
            label="Chemin trouvé"
            value={result.hamiltonian.path.join(' → ')}
          />
        )}
        {result.hamiltonian.cycle.length > 0 && (
          <PropertyRow
            label="Circuit trouvé"
            value={result.hamiltonian.cycle.join(' → ')}
          />
        )}
      </Section>

      <Section title="Matrice d'adjacence (0/1)">
        <ScrollView horizontal showsHorizontalScrollIndicator>
          <View>
            <View style={styles.matrixRow}>
              <Text style={[styles.matrixCell, styles.matrixHeader]}> </Text>
              {result.matrix.vertices.map((vertex) => (
                <Text key={vertex} style={[styles.matrixCell, styles.matrixHeader]}>
                  {vertex}
                </Text>
              ))}
            </View>
            {result.matrix.matrix.map((row, rowIndex) => (
              <View key={result.matrix.vertices[rowIndex]} style={styles.matrixRow}>
                <Text style={[styles.matrixCell, styles.matrixHeader]}>
                  {result.matrix.vertices[rowIndex]}
                </Text>
                {row.map((value, columnIndex) => (
                  <Text
                    key={`${rowIndex}-${columnIndex}`}
                    style={styles.matrixCell}
                  >
                    {value}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      </Section>
      {result.weightMatrix ? (
        <Section title="Matrice des poids">
          <ScrollView horizontal showsHorizontalScrollIndicator>
            <View>
              <View style={styles.matrixRow}>
                <Text style={[styles.matrixCell, styles.matrixHeader]}> </Text>
                {result.weightMatrix.vertices.map((vertex) => (
                  <Text key={vertex} style={[styles.matrixCell, styles.matrixHeader]}>
                    {vertex}
                  </Text>
                ))}
              </View>
              {result.weightMatrix.matrix.map((row, rowIndex) => (
                <View key={result.weightMatrix.vertices[rowIndex]} style={styles.matrixRow}>
                  <Text style={[styles.matrixCell, styles.matrixHeader]}>
                    {result.weightMatrix.vertices[rowIndex]}
                  </Text>
                  {row.map((value, columnIndex) => (
                    <Text
                      key={`${rowIndex}-${columnIndex}`}
                      style={styles.matrixCell}
                    >
                      {value === null ? '∞' : value}
                    </Text>
                  ))}
                </View>
              ))}
            </View>
          </ScrollView>
        </Section>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4f8' },
  content: { padding: 16, paddingBottom: 32 },
  summary: { marginBottom: 12 },
  title: { fontSize: 21, fontWeight: '700', color: '#111827' },
  subtitle: { marginTop: 4, fontSize: 13, color: '#6b7280' },
  section: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  sectionTitle: {
    color: '#1a56db',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 8,
  },
  propertyRow: {
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    paddingVertical: 8,
  },
  propertyLabel: { color: '#4b5563', fontSize: 13, fontWeight: '600' },
  propertyValueContainer: { marginTop: 2 },
  propertyValue: { color: '#111827', fontSize: 14, fontWeight: '700' },
  propertyDetail: { color: '#6b7280', fontSize: 12, lineHeight: 18, marginTop: 2 },
  muted: { color: '#9ca3af', fontSize: 13 },
  pathLabel: { color: '#4b5563', fontSize: 13, fontWeight: '600', marginTop: 8 },
  pathInputs: { alignItems: 'center', flexDirection: 'row', gap: 8, marginTop: 8 },
  pathInput: {
    borderColor: '#d1d5db',
    borderRadius: 8,
    borderWidth: 1,
    color: '#111827',
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  pathArrow: { color: '#6b7280', fontSize: 16 },
  pathResult: { color: '#1e40af', fontSize: 13, fontWeight: '700', marginTop: 8 },
  matrixRow: { flexDirection: 'row' },
  matrixCell: {
    borderColor: '#dbe3ef',
    borderWidth: 1,
    color: '#111827',
    fontSize: 13,
    minWidth: 44,
    paddingHorizontal: 10,
    paddingVertical: 8,
    textAlign: 'center',
  },
  matrixHeader: {
    backgroundColor: '#eff6ff',
    color: '#1e40af',
    fontWeight: '700',
  },
});
