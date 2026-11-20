/**
 * Graph coloring and exam scheduling screen — Phase 6.
 */

import React, { useEffect, useRef, useState } from 'react';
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

import GraphCanvas from '../components/GraphCanvas';
import { colorGraph, scheduleExams } from '../algorithms/coloring';
import { saveHistory } from '../db/historyRepository';
import useGraphStore from '../store/graphStore';
import useAuthStore from '../store/authStore';

const TABS = {
  COLORING: 'coloring',
  SCHEDULE: 'schedule',
};

function ResultCard({ result }) {
  if (!result) return null;
  const coloring = result.coloring;
  if (!coloring?.ok) {
    return (
      <View style={styles.errorCard}>
        <Text style={styles.errorTitle}>Coloration impossible</Text>
        <Text style={styles.errorText}>
          {coloring?.error?.message || result.errors?.join('\n')}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.resultCard}>
      <Text style={styles.sectionTitle}>
        {result.periods ? 'Planning obtenu' : 'Résultat de la coloration'}
      </Text>
      <Text style={styles.chromaticNumber}>
        {coloring.chromaticNumber} {coloring.chromaticNumber > 1 ? 'couleurs' : 'couleur'}
      </Text>
      {result.periods ? (
        result.periods.map((period) => (
          <View key={period.period} style={styles.periodRow}>
            <Text style={styles.periodTitle}>Période {period.period}</Text>
            <Text style={styles.periodExams}>{period.exams.join(', ')}</Text>
          </View>
        ))
      ) : (
        coloring.classes.map((members, index) => (
          <View key={index} style={styles.periodRow}>
            <Text style={styles.periodTitle}>Couleur {index + 1}</Text>
            <Text style={styles.periodExams}>{members.join(', ')}</Text>
          </View>
        ))
      )}
    </View>
  );
}

export default function ColoringScreen() {
  const db = useSQLiteContext();
  const graph = useGraphStore((state) => state.graph);
  const graphId = useGraphStore((state) => state.savedId);
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const canvasRef = useRef(null);
  const [activeTab, setActiveTab] = useState(TABS.COLORING);
  const [coloringResult, setColoringResult] = useState(null);
  const [scheduleResult, setScheduleResult] = useState(null);
  const [examInput, setExamInput] = useState(graph.vertices.join(', '));
  const [conflictInput, setConflictInput] = useState(
    graph.edges.map((edge) => `${edge.from}-${edge.to}`).join('\n')
  );
  const [error, setError] = useState('');

  useEffect(() => {
    canvasRef.current?.setGraph(graph);
  }, [graph]);

  useEffect(() => {
    if (coloringResult?.coloring?.ok) {
      canvasRef.current?.highlightColoring(coloringResult.coloring.coloring);
    }
  }, [coloringResult]);

  function persistResult(type, result) {
    saveHistory(db, {
      graphId,
      userId,
      graph: result.graph || graph,
      type,
      result,
    }).catch((saveError) => {
      Alert.alert(
        'Historique indisponible',
        `Le résultat est disponible, mais son enregistrement a échoué : ${saveError.message}`
      );
    });
  }

  function runColoring() {
    setError('');
    const result = colorGraph(graph);
    setColoringResult(result);
    if (result.ok) {
      persistResult('coloring', result);
    } else {
      setError(result.error.message);
    }
  }

  function parseConflicts() {
    return conflictInput
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split(/\s*(?:->|-)\s*/);
        return [parts[0], parts[1]];
      });
  }

  function runSchedule() {
    setError('');
    const exams = examInput
      .split(/[,;\n]/)
      .map((exam) => exam.trim())
      .filter(Boolean);
    if (exams.length === 0) {
      setError('Saisissez au moins un examen.');
      return;
    }

    const result = scheduleExams(exams, parseConflicts());
    setScheduleResult(result);
    if (result.ok) {
      persistResult('coloring', result);
    } else {
      setError(result.errors.join('\n'));
    }
  }

  const activeResult = activeTab === TABS.COLORING ? coloringResult : scheduleResult;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>Coloration</Text>
      <Text style={styles.subtitle}>
        Coloration exacte par backtracking, limitée à 12 sommets.
      </Text>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === TABS.COLORING && styles.tabActive]}
          onPress={() => setActiveTab(TABS.COLORING)}
        >
          <Text style={styles.tabText}>Coloration pure</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === TABS.SCHEDULE && styles.tabActive]}
          onPress={() => setActiveTab(TABS.SCHEDULE)}
        >
          <Text style={styles.tabText}>Planning d&apos;examens</Text>
        </TouchableOpacity>
      </View>

      {activeTab === TABS.COLORING ? (
        <>
          <View style={styles.canvas}>
            <GraphCanvas ref={canvasRef} />
          </View>
          <View style={styles.card}>
            <Text style={styles.info}>
              {graph.vertices.length} sommets · {graph.edges.length} arêtes
            </Text>
            <TouchableOpacity style={styles.primaryButton} onPress={runColoring}>
              <Text style={styles.primaryButtonText}>Calculer la coloration</Text>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <View style={styles.card}>
          <Text style={styles.label}>Examens</Text>
          <TextInput
            style={styles.textArea}
            multiline
            value={examInput}
            onChangeText={setExamInput}
            placeholder="M1, M2, M3, M4"
          />
          <Text style={styles.label}>Conflits, un par ligne</Text>
          <TextInput
            style={styles.textArea}
            multiline
            value={conflictInput}
            onChangeText={setConflictInput}
            placeholder={'M1-M2\nM2-M3'}
          />
          <Text style={styles.hint}>
            Deux examens en conflit ne peuvent pas être dans la même période.
          </Text>
          <TouchableOpacity style={styles.primaryButton} onPress={runSchedule}>
            <Text style={styles.primaryButtonText}>Générer le planning</Text>
          </TouchableOpacity>
        </View>
      )}

      {error ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorTitle}>Erreur</Text>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
      <ResultCard result={activeResult} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4f8' },
  content: { padding: 16, paddingBottom: 32 },
  title: { color: '#111827', fontSize: 21, fontWeight: '700' },
  subtitle: { color: '#6b7280', fontSize: 13, lineHeight: 18, marginTop: 4 },
  tabs: { flexDirection: 'row', gap: 8, marginTop: 14 },
  tab: {
    alignItems: 'center',
    backgroundColor: '#e5e7eb',
    borderRadius: 8,
    flex: 1,
    padding: 10,
  },
  tabActive: { backgroundColor: '#1a56db' },
  tabText: { color: '#111827', fontSize: 12, fontWeight: '700' },
  canvas: {
    backgroundColor: '#fff',
    borderRadius: 12,
    height: 260,
    marginTop: 12,
    overflow: 'hidden',
  },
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
  info: { color: '#6b7280', fontSize: 13 },
  label: { color: '#4b5563', fontSize: 13, fontWeight: '700', marginBottom: 6, marginTop: 8 },
  textArea: {
    borderColor: '#d1d5db',
    borderRadius: 8,
    borderWidth: 1,
    color: '#111827',
    minHeight: 70,
    padding: 10,
    textAlignVertical: 'top',
  },
  hint: { color: '#9ca3af', fontSize: 12, lineHeight: 17, marginTop: 8 },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#1a56db',
    borderRadius: 8,
    marginTop: 12,
    padding: 12,
  },
  primaryButtonText: { color: '#fff', fontSize: 14, fontWeight: '700' },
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
  resultCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginTop: 12,
    padding: 14,
  },
  sectionTitle: { color: '#1a56db', fontSize: 15, fontWeight: '700' },
  chromaticNumber: { color: '#111827', fontSize: 20, fontWeight: '700', marginVertical: 8 },
  periodRow: {
    borderBottomColor: '#f3f4f6',
    borderBottomWidth: 1,
    paddingVertical: 8,
  },
  periodTitle: { color: '#4b5563', fontSize: 13, fontWeight: '700' },
  periodExams: { color: '#111827', fontSize: 14, marginTop: 2 },
});
