/**
 * Galerie paginée des graphes publics.
 */

import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useFocusEffect } from '@react-navigation/native';

import { createGraph, getAllGraphs } from '../db/graphRepository';
import { graphsAPI, healthAPI } from '../utils/api';

const PAGE_SIZE = 20;

export default function CollectionScreen() {
  const db = useSQLiteContext();
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [networkState, setNetworkState] = useState('unknown');

  const fetchGraphs = useCallback(async (nextOffset = 0) => {
    if (nextOffset === 0) setLoading(true);
    else setLoadingMore(true);
    setError('');
    try {
      const { data } = await graphsAPI.list(PAGE_SIZE, nextOffset);
      setItems((current) => nextOffset === 0 ? data.items : [...current, ...data.items]);
      setTotal(data.total);
      setOffset(nextOffset);
      setNetworkState('online');
    } catch {
      setNetworkState('unavailable');
      setError('Serveur indisponible. Vérifiez la connexion ou l’URL dans Paramètres.');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    fetchGraphs();
  }, [fetchGraphs]));

  async function checkHealth() {
    try {
      await healthAPI.check();
      setNetworkState('online');
    } catch {
      setNetworkState('unavailable');
    }
  }

  async function importGraph(item) {
    try {
      const localGraphs = await getAllGraphs(db);
      if (localGraphs.some((graph) => graph.remoteId === item.id)) {
        Alert.alert('Déjà importé', 'Ce graphe existe déjà dans Mes Graphes.');
        return;
      }
      await createGraph(db, {
        name: item.title,
        directed: item.directed,
        weighted: item.weighted,
        vertices: item.vertices,
        edges: item.edges,
        source: 'remote',
        remoteId: item.id,
      });
      Alert.alert('Importé', 'Le graphe est maintenant disponible dans Mes Graphes.');
    } catch (importError) {
      Alert.alert('Erreur', `Impossible d’importer le graphe : ${importError.message}`);
    }
  }

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#1a56db" /></View>;

  return (
    <View style={styles.container}>
      {networkState === 'unavailable' ? (
        <TouchableOpacity style={styles.banner} onPress={() => { checkHealth(); fetchGraphs(); }}>
          <Text style={styles.bannerText}>Serveur indisponible · Réessayer</Text>
        </TouchableOpacity>
      ) : null}
      <Text style={styles.header}>Collection ({total} graphes)</Text>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        onRefresh={() => fetchGraphs()}
        refreshing={loading}
        onEndReached={() => {
          if (!loadingMore && offset + PAGE_SIZE < total) fetchGraphs(offset + PAGE_SIZE);
        }}
        onEndReachedThreshold={0.4}
        ListFooterComponent={loadingMore ? <ActivityIndicator color="#1a56db" /> : null}
        ListEmptyComponent={(
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Aucun graphe publié</Text>
            <Text style={styles.emptyText}>
              Les graphes locaux restent dans Mes Graphes. Utilisez le bouton
              Publier pour créer une copie publique dans cette collection.
            </Text>
          </View>
        )}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardMeta}>
              Par {item.author_name} · {item.vertices.length} sommets ·{' '}
              {item.directed ? 'Orienté' : 'Non orienté'} {item.weighted ? '· Valué' : ''}
            </Text>
            <TouchableOpacity style={styles.importButton} onPress={() => importGraph(item)}>
              <Text style={styles.importText}>Importer localement</Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: '#f0f4f8', flex: 1 },
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  banner: { backgroundColor: '#fef3c7', padding: 10 },
  bannerText: { color: '#92400e', fontSize: 13, fontWeight: '700', textAlign: 'center' },
  header: { color: '#111827', fontSize: 18, fontWeight: '700', margin: 16 },
  list: { paddingHorizontal: 16, paddingBottom: 24 },
  card: { backgroundColor: '#fff', borderRadius: 12, marginBottom: 12, padding: 16 },
  cardTitle: { color: '#111827', fontSize: 16, fontWeight: '600' },
  cardMeta: { color: '#6b7280', fontSize: 13, marginTop: 5 },
  importButton: { alignItems: 'center', borderColor: '#1a56db', borderRadius: 8, borderWidth: 1, marginTop: 12, padding: 9 },
  importText: { color: '#1a56db', fontSize: 13, fontWeight: '700' },
  emptyText: { color: '#9ca3af', lineHeight: 18, marginTop: 8, textAlign: 'center' },
  empty: { alignItems: 'center', marginTop: 32, paddingHorizontal: 24 },
  emptyTitle: { color: '#374151', fontSize: 16, fontWeight: '700' },
  errorText: { color: '#b45309', fontSize: 13, marginHorizontal: 16, marginBottom: 8 },
});
