/**
 * screens/MyGraphsScreen.js
 * Liste des graphes locaux + actions Créer / Importer / Supprimer.
 */

import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useFocusEffect } from '@react-navigation/native';

import useGraphStore from '../store/graphStore';
import { getAllGraphs, deleteGraph } from '../db/graphRepository';
import { graphsAPI } from '../utils/api';

export default function MyGraphsScreen({ navigation }) {
  const db         = useSQLiteContext();
  const storeLoad  = useGraphStore((s) => s.loadGraph);
  const storeNew   = useGraphStore((s) => s.newGraph);

  const [graphs, setGraphs]   = useState([]);
  const [loading, setLoading] = useState(true);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const list = await getAllGraphs(db);
      setGraphs(list);
    } catch (err) {
      Alert.alert('Erreur', 'Impossible de charger les graphes : ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [db]);

  // Recharge la liste à chaque fois que l'écran reprend le focus
  useFocusEffect(
    useCallback(() => {
      loadList();
    }, [loadList])
  );

  function handleNew() {
    storeNew(false, false);
    navigation.navigate('Éditeur', { restoreDraft: true });
  }

  function handleImport() {
    storeNew(false, false);
    navigation.navigate('Éditeur', { openTextInput: true });
  }

  function handleOpen(item) {
    storeLoad(
      { directed: item.directed, weighted: item.weighted, vertices: item.vertices, edges: item.edges },
      item.name,
      item.id
    );
    navigation.navigate('Éditeur');
  }

  function handleDelete(item) {
    Alert.alert(
      'Supprimer',
      `Supprimer "${item.name}" ? Cette action est irréversible.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            await deleteGraph(db, item.id);
            loadList();
          },
        },
      ]
    );
  }

  async function handlePublish(item) {
    try {
      await graphsAPI.publish({
        title: item.name,
        directed: item.directed,
        weighted: item.weighted,
        vertices: item.vertices,
        edges: item.edges,
      });
      Alert.alert('Publié', 'Le graphe est disponible dans la collection partagée.');
    } catch (error) {
      const message = error.response?.data?.message || error.message;
      Alert.alert('Publication impossible', message);
    }
  }

  function formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1a56db" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={graphs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <TouchableOpacity style={styles.newBtn} onPress={handleNew}>
            <Text style={styles.newBtnIcon}>＋</Text>
            <Text style={styles.newBtnText}>Nouveau graphe</Text>
          </TouchableOpacity>
        }
        ListFooterComponent={
          <TouchableOpacity style={styles.importBtn} onPress={handleImport}>
            <Text style={styles.importBtnText}>Importer une liste ou une matrice</Text>
          </TouchableOpacity>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>◈</Text>
            <Text style={styles.emptyTitle}>Aucun graphe sauvegardé</Text>
            <Text style={styles.emptyHint}>
              Créez votre premier graphe en appuyant sur « Nouveau graphe ».
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => handleOpen(item)} activeOpacity={0.8}>
            <View style={styles.cardLeft}>
              <Text style={styles.cardName} numberOfLines={1}>{item.name}</Text>
              <Text style={styles.cardMeta}>
                {item.vertices.length} sommets · {item.edges.length} arêtes
                {' · '}{item.directed ? 'Orienté' : 'Non orienté'}
                {item.weighted ? ' · Valué' : ''}
              </Text>
              <Text style={styles.cardDate}>{formatDate(item.updatedAt)}</Text>
            </View>
            <View style={styles.cardActions}>
              <TouchableOpacity style={styles.publishBtn} onPress={() => handlePublish(item)}>
                <Text style={styles.publishText}>Publier</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => handleDelete(item)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.deleteBtnText}>🗑</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4f8' },
  center:    { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list:      { padding: 16, paddingBottom: 32 },

  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a56db',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    gap: 10,
  },
  newBtnIcon: { fontSize: 22, color: '#fff', fontWeight: '700' },
  newBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },
  importBtn: {
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1a56db',
    borderRadius: 10,
    padding: 12,
    marginTop: 4,
  },
  importBtnText: { color: '#1a56db', fontSize: 14, fontWeight: '700' },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  cardLeft:  { flex: 1 },
  cardName:  { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 3 },
  cardMeta:  { fontSize: 12, color: '#6b7280', marginBottom: 2 },
  cardDate:  { fontSize: 11, color: '#9ca3af' },
  cardActions: { alignItems: 'flex-end', gap: 8 },
  publishBtn: { backgroundColor: '#eff6ff', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 5 },
  publishText: { color: '#1a56db', fontSize: 11, fontWeight: '700' },
  deleteBtn: { padding: 6 },
  deleteBtnText: { fontSize: 18 },

  empty:      { alignItems: 'center', marginTop: 60, paddingHorizontal: 32 },
  emptyIcon:  { fontSize: 48, color: '#d1d5db', marginBottom: 12 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: '#374151', marginBottom: 8 },
  emptyHint:  { fontSize: 13, color: '#9ca3af', textAlign: 'center', lineHeight: 20 },
});
