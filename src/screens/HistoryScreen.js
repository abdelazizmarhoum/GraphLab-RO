/**
 * Historique local des calculs, consultable hors ligne.
 */

import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useFocusEffect } from '@react-navigation/native';

import { getHistory } from '../db/historyRepository';
import useGraphStore from '../store/graphStore';
import useAuthStore from '../store/authStore';

const TYPE_LABELS = {
  analyze: 'Analyse',
  dijkstra: 'Dijkstra',
  bellman_ford: 'Bellman-Ford',
  coloring: 'Coloration',
  matrix: 'Matrice',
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
    return `${item.result.coloring.chromaticNumber} couleur(s)`;
  }
  if (item.result?.cost !== undefined && item.result.cost !== null) {
    return `Coût : ${item.result.cost}`;
  }
  return 'Résultat disponible hors ligne';
}

export default function HistoryScreen({ navigation }) {
  const db = useSQLiteContext();
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const loadGraph = useGraphStore((state) => state.loadGraph);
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

  useFocusEffect(useCallback(() => {
    loadHistory();
  }, [loadHistory]));

  function reopen(item) {
    loadGraph(item.graph, 'Graphe historique', item.graphId);
    setSelected(null);
    navigation.navigate('Graphes', { screen: 'Éditeur' });
  }

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#1a56db" /></View>;
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        onRefresh={loadHistory}
        refreshing={loading}
        ListEmptyComponent={(
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Aucun calcul enregistré</Text>
            <Text style={styles.emptyHint}>Les analyses et calculs apparaîtront ici, même hors ligne.</Text>
          </View>
        )}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => setSelected(item)}>
            <View style={styles.cardBody}>
              <Text style={styles.cardTitle}>{TYPE_LABELS[item.type] || item.type}</Text>
              <Text style={styles.cardMeta}>{formatDate(item.createdAt)}</Text>
              <Text style={styles.cardSummary}>{resultSummary(item)}</Text>
            </View>
            <Text style={styles.open}>Détails ›</Text>
          </TouchableOpacity>
        )}
      />

      <Modal visible={Boolean(selected)} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setSelected(null)}>
          <Pressable style={styles.modalCard} onPress={(event) => event.stopPropagation()}>
            {selected ? (
              <>
                <Text style={styles.modalTitle}>{TYPE_LABELS[selected.type] || selected.type}</Text>
                <Text style={styles.cardMeta}>{formatDate(selected.createdAt)}</Text>
                <Text selectable style={styles.json}>
                  {JSON.stringify({ result: selected.result, trace: selected.trace }, null, 2)}
                </Text>
                <TouchableOpacity style={styles.primaryButton} onPress={() => reopen(selected)}>
                  <Text style={styles.primaryText}>Rouvrir le graphe hors ligne</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.closeButton} onPress={() => setSelected(null)}>
                  <Text style={styles.closeText}>Fermer</Text>
                </TouchableOpacity>
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4f8' },
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  list: { padding: 16, paddingBottom: 32, flexGrow: 1 },
  card: { alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, flexDirection: 'row', marginBottom: 10, padding: 15 },
  cardBody: { flex: 1 },
  cardTitle: { color: '#111827', fontSize: 16, fontWeight: '700' },
  cardMeta: { color: '#9ca3af', fontSize: 12, marginTop: 3 },
  cardSummary: { color: '#4b5563', fontSize: 13, marginTop: 7 },
  open: { color: '#1a56db', fontSize: 12, fontWeight: '700' },
  empty: { alignItems: 'center', marginTop: 70, paddingHorizontal: 24 },
  emptyTitle: { color: '#374151', fontSize: 17, fontWeight: '700' },
  emptyHint: { color: '#9ca3af', fontSize: 13, marginTop: 8, textAlign: 'center' },
  modalBackdrop: { backgroundColor: 'rgba(17,24,39,0.45)', flex: 1, justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#fff', borderTopLeftRadius: 18, borderTopRightRadius: 18, maxHeight: '85%', padding: 18 },
  modalTitle: { color: '#111827', fontSize: 18, fontWeight: '700' },
  json: { backgroundColor: '#f9fafb', color: '#374151', fontFamily: 'monospace', fontSize: 11, marginTop: 14, maxHeight: 280, padding: 10 },
  primaryButton: { alignItems: 'center', backgroundColor: '#1a56db', borderRadius: 8, marginTop: 14, padding: 12 },
  primaryText: { color: '#fff', fontWeight: '700' },
  closeButton: { alignItems: 'center', padding: 12 },
  closeText: { color: '#6b7280', fontWeight: '600' },
});
