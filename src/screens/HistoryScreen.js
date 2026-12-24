/**
 * screens/HistoryScreen.js
 * Offline computation history — Modern Precision Lab styled.
 */

import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { getHistory } from '../db/historyRepository';
import useGraphStore from '../store/graphStore';
import useAuthStore from '../store/authStore';
import useTheme from '../theme/useTheme';
import { MONO_FONT } from '../theme/tokens';
import {
  Badge,
  Button,
  Card,
  EmptyState,
} from '../components/ui/Primitives';

const TYPE_META = {
  analyze:      { label: 'Analyse',      icon: 'analytics-outline',     tone: 'indigo' },
  dijkstra:     { label: 'Dijkstra',     icon: 'navigate-outline',      tone: 'cyan' },
  bellman_ford: { label: 'Bellman-Ford', icon: 'git-branch-outline',    tone: 'warning' },
  coloring:     { label: 'Coloration',   icon: 'color-palette-outline', tone: 'success' },
  matrix:       { label: 'Matrice',      icon: 'grid-outline',          tone: 'neutral' },
};

function formatDate(value) {
  return new Date(value).toLocaleString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function resultSummary(item) {
  if (item.type === 'analyze') {
    return `${item.graph.vertices.length} sommets · ${item.graph.edges.length} arêtes`;
  }
  if (item.result?.coloring?.chromaticNumber) {
    return `χ(G) = ${item.result.coloring.chromaticNumber} couleur(s)`;
  }
  if (item.result?.chromaticNumber) {
    return `χ(G) = ${item.result.chromaticNumber} couleur(s)`;
  }
  if (item.result?.cost !== undefined && item.result.cost !== null) {
    return `Coût optimal : ${item.result.cost}`;
  }
  return 'Résultat disponible hors ligne';
}

export default function HistoryScreen({ navigation }) {
  const db = useSQLiteContext();
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const loadGraph = useGraphStore((state) => state.loadGraph);
  const { colors, radius, typography } = useTheme();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await getHistory(db, userId));
    } catch (error) {
      Alert.alert('Erreur', `Impossible de charger l'historique : ${error.message}`);
    } finally {
      setLoading(false);
    }
  }, [db, userId]);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  function reopen(item) {
    loadGraph(item.graph, 'Graphe historique', item.graphId);
    setSelected(null);
    navigation.navigate('Graphes', { screen: 'Éditeur' });
  }

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        onRefresh={loadHistory}
        refreshing={loading}
        ListEmptyComponent={
          <EmptyState
            icon="time-outline"
            title="Aucun calcul enregistré"
            hint="Vos analyses, plus courts chemins et colorations apparaîtront ici et resteront consultables hors ligne."
          />
        }
        renderItem={({ item }) => {
          const meta = TYPE_META[item.type] || {
            label: item.type,
            icon: 'document-text-outline',
            tone: 'neutral',
          };
          return (
            <TouchableOpacity activeOpacity={0.82} onPress={() => setSelected(item)}>
              <Card style={styles.card}>
                <View style={styles.cardRow}>
                  <View
                    style={[
                      styles.iconBox,
                      {
                        backgroundColor: colors.primarySoft,
                        borderColor: colors.primaryBorder,
                        borderRadius: radius.md,
                      },
                    ]}
                  >
                    <Ionicons name={meta.icon} size={18} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.topLine}>
                      <Badge label={meta.label} tone={meta.tone} />
                      <Text style={[typography.caption, { color: colors.textMuted }]}>
                        {formatDate(item.createdAt)}
                      </Text>
                    </View>
                    <Text
                      style={[typography.bodyMedium, { color: colors.text, marginTop: 6 }]}
                      numberOfLines={1}
                    >
                      {resultSummary(item)}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </View>
              </Card>
            </TouchableOpacity>
          );
        }}
      />

      <Modal
        visible={Boolean(selected)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelected(null)}
      >
        <Pressable
          style={[styles.modalBackdrop, { backgroundColor: colors.backdrop }]}
          onPress={() => setSelected(null)}
        >
          <Pressable
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={(event) => event.stopPropagation()}
          >
            {selected ? (
              <>
                <View style={[styles.modalHandle, { backgroundColor: colors.borderStrong }]} />
                <View style={styles.modalHeader}>
                  <Text style={[typography.h2, { color: colors.text }]}>
                    {TYPE_META[selected.type]?.label || selected.type}
                  </Text>
                  <Badge label={formatDate(selected.createdAt)} tone="neutral" />
                </View>

                <ScrollView
                  style={[
                    styles.jsonWrap,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                      borderRadius: radius.md,
                    },
                  ]}
                >
                  <Text selectable style={[styles.json, { color: colors.textSecondary }]}>
                    {JSON.stringify({ result: selected.result, trace: selected.trace }, null, 2)}
                  </Text>
                </ScrollView>

                <Button
                  label="Rouvrir le graphe dans l'éditeur"
                  icon="open-outline"
                  size="lg"
                  onPress={() => reopen(selected)}
                  style={{ marginTop: 14 }}
                />
                <Button
                  label="Fermer"
                  variant="ghost"
                  onPress={() => setSelected(null)}
                  style={{ marginTop: 4 }}
                />
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, paddingBottom: 32, flexGrow: 1 },
  card: { marginBottom: 10, padding: 14 },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: {
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end' },
  modalCard: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    maxHeight: '85%',
    padding: 20,
    paddingBottom: 26,
  },
  modalHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  jsonWrap: {
    borderWidth: 1,
    maxHeight: 280,
    padding: 12,
  },
  json: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    lineHeight: 16,
  },
});
