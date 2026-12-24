/**
 * screens/ColoringScreen.js
 * Exact graph coloring & exam conflict scheduling — Modern Precision Lab styled.
 * Also fixes pure-coloring result normalization so both tabs display results & canvas colors.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import GraphCanvas from '../components/GraphCanvas';
import { colorGraph, scheduleExams } from '../algorithms/coloring';
import { saveHistory } from '../db/historyRepository';
import useGraphStore from '../store/graphStore';
import useAuthStore from '../store/authStore';
import useTheme from '../theme/useTheme';
import { GRAPH_COLOR_PALETTE, MONO_FONT } from '../theme/tokens';
import {
  Badge,
  Banner,
  Button,
  Card,
  SectionHeader,
  SegmentedControl,
} from '../components/ui/Primitives';

const TABS = {
  COLORING: 'coloring',
  SCHEDULE: 'schedule',
};

/**
 * Normalizes both colorGraph() (flat) and scheduleExams() (nested) outputs.
 */
function extractColoring(result) {
  if (!result) return null;
  if (result.periods) return result.coloring;
  return result;
}

function ResultCard({ result }) {
  const { colors, radius, typography } = useTheme();
  if (!result) return null;

  const coloring = extractColoring(result);
  if (!coloring?.ok) {
    return (
      <Banner
        tone="danger"
        title="Coloration impossible"
        message={coloring?.error?.message || result.errors?.join('\n')}
        style={{ marginTop: 12 }}
      />
    );
  }

  const rows = result.periods
    ? result.periods.map((p, i) => ({
        key: `p-${p.period}`,
        label: `Période ${p.period}`,
        members: p.exams,
        color: GRAPH_COLOR_PALETTE[i % GRAPH_COLOR_PALETTE.length],
      }))
    : (coloring.classes || []).map((members, i) => ({
        key: `c-${i}`,
        label: `Couleur ${i + 1}`,
        members,
        color: GRAPH_COLOR_PALETTE[i % GRAPH_COLOR_PALETTE.length],
      }));

  return (
    <>
      <SectionHeader
        title={result.periods ? 'Planning obtenu' : 'Résultat de la coloration'}
        right={
          <Badge
            label={`χ(G) = ${coloring.chromaticNumber}`}
            tone="indigo"
          />
        }
      />
      <Card>
        {rows.map((row, idx) => (
          <View
            key={row.key}
            style={[
              styles.periodRow,
              idx < rows.length - 1 && {
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
              },
            ]}
          >
            <View style={styles.periodLeft}>
              <View style={[styles.swatch, { backgroundColor: row.color }]} />
              <Text style={[typography.bodyMedium, { color: colors.text }]}>
                {row.label}
              </Text>
            </View>
            <View style={styles.memberChips}>
              {row.members.map((m) => (
                <View
                  key={m}
                  style={[
                    styles.memberChip,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                      borderRadius: radius.xs,
                    },
                  ]}
                >
                  <Text style={[styles.memberText, { color: colors.text }]}>{m}</Text>
                </View>
              ))}
            </View>
          </View>
        ))}
      </Card>
    </>
  );
}

export default function ColoringScreen() {
  const db = useSQLiteContext();
  const graph = useGraphStore((state) => state.graph);
  const graphId = useGraphStore((state) => state.savedId);
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const { colors, radius, typography } = useTheme();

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
    const coloring = extractColoring(coloringResult);
    if (coloring?.ok && coloring.coloring) {
      canvasRef.current?.highlightColoring(coloring.coloring);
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
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[typography.h1, { color: colors.text }]}>Coloration</Text>
      <Text style={[typography.body, { color: colors.textSecondary, marginTop: 4 }]}>
        Coloration exacte par backtracking (≤ 12 sommets) et planification d&apos;examens.
      </Text>

      <SegmentedControl
        value={activeTab}
        onChange={setActiveTab}
        options={[
          { value: TABS.COLORING, label: 'Coloration pure',    icon: 'color-palette-outline' },
          { value: TABS.SCHEDULE, label: "Planning d'examens", icon: 'calendar-outline' },
        ]}
        style={{ marginTop: 14 }}
      />

      {activeTab === TABS.COLORING ? (
        <>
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
          </View>
          <Card style={{ marginTop: 12 }}>
            <View style={styles.infoRow}>
              <Text style={[typography.bodyMedium, { color: colors.text }]}>Graphe courant</Text>
              <Badge
                label={`${graph.vertices.length} sommets · ${graph.edges.length} arêtes`}
                tone="neutral"
              />
            </View>
            <Button
              label="Calculer la coloration"
              icon="color-wand-outline"
              size="lg"
              onPress={runColoring}
              style={{ marginTop: 12 }}
            />
          </Card>
        </>
      ) : (
        <Card style={{ marginTop: 12 }}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Examens</Text>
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
            value={examInput}
            onChangeText={setExamInput}
            placeholder="M1, M2, M3, M4"
            placeholderTextColor={colors.textMuted}
          />
          <Text style={[styles.label, { color: colors.textSecondary, marginTop: 12 }]}>
            Conflits (un par ligne)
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
            value={conflictInput}
            onChangeText={setConflictInput}
            placeholder={'M1-M2\nM2-M3'}
            placeholderTextColor={colors.textMuted}
          />
          <Text style={[typography.caption, { color: colors.textMuted, marginTop: 8 }]}>
            Deux examens en conflit ne peuvent pas être planifiés dans la même période.
          </Text>
          <Button
            label="Générer le planning"
            icon="calendar-outline"
            size="lg"
            onPress={runSchedule}
            style={{ marginTop: 14 }}
          />
        </Card>
      )}

      {error ? (
        <Banner tone="danger" title="Erreur" message={error} style={{ marginTop: 12 }} />
      ) : null}

      <ResultCard result={activeResult} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 36 },
  canvasWrap: {
    height: 260,
    marginTop: 12,
    overflow: 'hidden',
    borderWidth: 1,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  textArea: {
    borderWidth: 1,
    minHeight: 74,
    padding: 10,
    textAlignVertical: 'top',
    fontSize: 13,
    fontFamily: MONO_FONT,
  },
  periodRow: {
    paddingVertical: 10,
  },
  periodLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  swatch: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  memberChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  memberChip: {
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  memberText: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: MONO_FONT,
  },
});
