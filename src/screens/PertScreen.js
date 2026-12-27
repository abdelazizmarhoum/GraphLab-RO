/**
 * screens/PertScreen.js
 * Méthode PERT / CPM (Ordonnancement de projet & Chemin Critique).
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import GraphCanvas from '../components/GraphCanvas';
import { computePertCpm, SAMPLE_PERT_TASKS } from '../algorithms/pertCpm';
import { formatPertReport } from '../utils/exporters';
import useTheme from '../theme/useTheme';
import { MONO_FONT } from '../theme/tokens';
import {
  Badge,
  Banner,
  Button,
  Card,
  SectionHeader,
} from '../components/ui/Primitives';

export default function PertScreen() {
  const { colors, radius, typography } = useTheme();
  const canvasRef = useRef(null);

  const [tasks, setTasks] = useState(SAMPLE_PERT_TASKS);
  const [newId, setNewId] = useState('');
  const [newDuration, setNewDuration] = useState('');
  const [newPreds, setNewPreds] = useState('');

  const result = useMemo(() => computePertCpm(tasks), [tasks]);

  useEffect(() => {
    if (!result.ok) return undefined;
    canvasRef.current?.setGraph(result.dagGraph);
    const timer = setTimeout(() => {
      canvasRef.current?.resetLayout('breadthfirst');
      canvasRef.current?.highlightPath(result.criticalHighlightPath);
    }, 220);
    return () => clearTimeout(timer);
  }, [result]);

  function addTask() {
    const id = newId.trim();
    const duration = parseFloat(newDuration);
    if (!id || Number.isNaN(duration) || duration < 0) return;
    const predecessors = newPreds
      .split(/[,;\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    setTasks((prev) => [...prev, { id, duration, predecessors }]);
    setNewId('');
    setNewDuration('');
    setNewPreds('');
  }

  function removeTask(id) {
    setTasks((prev) =>
      prev
        .filter((t) => t.id !== id)
        .map((t) => ({
          ...t,
          predecessors: t.predecessors.filter((p) => p !== id),
        }))
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <Text style={[typography.h1, { color: colors.text }]}>PERT / CPM</Text>
        <Badge label="Chemin Critique" tone="indigo" />
      </View>
      <Text style={[typography.body, { color: colors.textSecondary, marginTop: 4 }]}>
        Ordonnancement de tâches : dates au plus tôt/tard (ES, EF, LS, LF), marges et chemin critique.
      </Text>

      {/* Add Task Card */}
      <SectionHeader
        title="Tâches du projet"
        right={
          <TouchableOpacity onPress={() => setTasks(SAMPLE_PERT_TASKS)}>
            <Text style={[styles.resetLink, { color: colors.primary }]}>Exemple cours</Text>
          </TouchableOpacity>
        }
      />
      <Card>
        <View style={styles.addRow}>
          <TextInput
            style={[
              styles.input,
              {
                width: 66,
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
                color: colors.text,
                borderRadius: radius.sm,
              },
            ]}
            value={newId}
            onChangeText={setNewId}
            placeholder="Nom"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
          />
          <TextInput
            style={[
              styles.input,
              {
                width: 72,
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
                color: colors.text,
                borderRadius: radius.sm,
              },
            ]}
            value={newDuration}
            onChangeText={setNewDuration}
            placeholder="Durée"
            placeholderTextColor={colors.textMuted}
            keyboardType="numeric"
          />
          <TextInput
            style={[
              styles.input,
              {
                flex: 1,
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
                color: colors.text,
                borderRadius: radius.sm,
              },
            ]}
            value={newPreds}
            onChangeText={setNewPreds}
            placeholder="Préd. (ex: A, B)"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
          />
          <Button icon="add" size="sm" onPress={addTask} />
        </View>

        <View style={styles.taskList}>
          {tasks.map((t) => (
            <View
              key={t.id}
              style={[
                styles.taskChip,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                  borderRadius: radius.sm,
                },
              ]}
            >
              <Text style={[styles.taskText, { color: colors.text }]}>
                {t.id} ({t.duration})
              </Text>
              {t.predecessors.length > 0 ? (
                <Text style={[styles.taskPred, { color: colors.textMuted }]}>
                  ← {t.predecessors.join(',')}
                </Text>
              ) : null}
              <TouchableOpacity onPress={() => removeTask(t.id)} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                <Ionicons name="close-circle" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </Card>

      {!result.ok ? (
        <Banner
          tone="danger"
          title="Ordonnancement impossible"
          message={result.error?.message}
          style={{ marginTop: 12 }}
        />
      ) : (
        <>
          {/* DAG Canvas with Critical Path */}
          <SectionHeader
            title="Réseau PERT (chemin critique surligné)"
            right={<Badge label={`Durée : ${result.projectDuration}`} tone="success" />}
          />
          <View
            style={[
              styles.canvasWrap,
              { borderColor: colors.border, borderRadius: radius.lg },
            ]}
          >
            <GraphCanvas ref={canvasRef} />
          </View>

          {/* Critical Path Summary */}
          <Card style={{ marginTop: 12 }}>
            <View style={styles.summaryTop}>
              <Text style={[typography.bodyMedium, { color: colors.text }]}>Chemin critique</Text>
              <Badge label={`Durée min = ${result.projectDuration}`} tone="danger" />
            </View>
            <View style={styles.pathChips}>
              {result.criticalPath.map((id, idx) => (
                <React.Fragment key={`${id}-${idx}`}>
                  <View
                    style={[
                      styles.critChip,
                      {
                        backgroundColor: colors.dangerSoft,
                        borderColor: colors.dangerBorder,
                        borderRadius: radius.xs,
                      },
                    ]}
                  >
                    <Text style={[styles.critChipText, { color: colors.danger }]}>{id}</Text>
                  </View>
                  {idx < result.criticalPath.length - 1 ? (
                    <Ionicons name="arrow-forward" size={14} color={colors.textMuted} />
                  ) : null}
                </React.Fragment>
              ))}
            </View>

            <Button
              label="Partager le rapport PERT"
              icon="share-outline"
              variant="secondary"
              size="sm"
              onPress={() => Share.share({ message: formatPertReport(result) })}
              style={{ marginTop: 12 }}
            />
          </Card>

          {/* Schedule Table */}
          <SectionHeader title="Tableau des dates & marges" />
          <Card>
            <ScrollView horizontal showsHorizontalScrollIndicator>
              <View
                style={[
                  styles.tableWrap,
                  { borderColor: colors.border, borderRadius: radius.sm },
                ]}
              >
                <View style={styles.tableRow}>
                  {['Tâche', 'Dur.', 'ES', 'EF', 'LS', 'LF', 'MT', 'ML'].map((h) => (
                    <Text
                      key={h}
                      style={[
                        styles.cell,
                        styles.headerCell,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderColor: colors.border,
                          color: colors.primary,
                        },
                      ]}
                    >
                      {h}
                    </Text>
                  ))}
                </View>
                {result.tasks.map((t) => (
                  <View key={t.id} style={styles.tableRow}>
                    {[t.id, t.duration, t.es, t.ef, t.ls, t.lf, t.totalSlack, t.freeSlack].map((val, cIdx) => (
                      <Text
                        key={cIdx}
                        style={[
                          styles.cell,
                          {
                            borderColor: colors.border,
                            backgroundColor: t.isCritical ? colors.dangerSoft : colors.surface,
                            color: t.isCritical ? colors.danger : colors.text,
                            fontWeight: cIdx === 0 || t.isCritical ? '700' : '500',
                          },
                        ]}
                      >
                        {val}
                      </Text>
                    ))}
                  </View>
                ))}
              </View>
            </ScrollView>
            <Text style={[typography.caption, { color: colors.textMuted, marginTop: 8 }]}>
              ES/EF : Début/Fin au plus tôt · LS/LF : Début/Fin au plus tard · MT : Marge totale · ML : Marge libre
            </Text>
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
  resetLink: { fontSize: 12, fontWeight: '700' },
  addRow: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  input: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 8,
    fontSize: 12,
    fontFamily: MONO_FONT,
  },
  taskList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
  taskChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  taskText: { fontSize: 12, fontWeight: '700', fontFamily: MONO_FONT },
  taskPred: { fontSize: 11, fontFamily: MONO_FONT },
  canvasWrap: {
    height: 240,
    overflow: 'hidden',
    borderWidth: 1,
  },
  summaryTop: {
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
  critChip: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  critChipText: { fontSize: 13, fontWeight: '800', fontFamily: MONO_FONT },
  tableWrap: { borderWidth: 1, overflow: 'hidden' },
  tableRow: { flexDirection: 'row' },
  cell: {
    width: 48,
    borderWidth: 0.5,
    paddingVertical: 7,
    paddingHorizontal: 4,
    textAlign: 'center',
    fontSize: 12,
    fontFamily: MONO_FONT,
  },
  headerCell: { fontWeight: '700' },
});
