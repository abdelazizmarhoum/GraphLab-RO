/**
 * screens/CollectionScreen.js
 * Galerie des graphes publics.
 * Implémentation complète en Phase 7.
 */

import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator,
} from 'react-native';

import { graphsAPI } from '../utils/api';

export default function CollectionScreen() {
  const [items, setItems]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [total, setTotal]     = useState(0);

  useEffect(() => {
    fetchGraphs();
  }, []);

  async function fetchGraphs() {
    setLoading(true);
    setError('');
    try {
      const { data } = await graphsAPI.list(20, 0);
      setItems(data.items);
      setTotal(data.total);
    } catch {
      setError('Impossible de charger la collection. Vérifiez votre connexion.');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1a56db" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={fetchGraphs}>
          <Text style={styles.retryText}>Réessayer</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Collection ({total} graphes)</Text>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardMeta}>
              Par {item.author_name} •{' '}
              {item.directed ? 'Orienté' : 'Non orienté'}{' '}
              {item.weighted ? '· Valué' : ''}
            </Text>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Aucun graphe dans la collection.</Text>
        }
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: '#f0f4f8' },
  center:      { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  header:      { fontSize: 18, fontWeight: '700', color: '#111827', margin: 16 },
  list:        { paddingHorizontal: 16, paddingBottom: 24 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTitle:   { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 4 },
  cardMeta:    { fontSize: 13, color: '#6b7280' },
  emptyText:   { textAlign: 'center', color: '#9ca3af', marginTop: 32 },
  errorText:   { color: '#dc2626', textAlign: 'center', marginBottom: 16 },
  retryButton: { backgroundColor: '#1a56db', borderRadius: 8, paddingHorizontal: 20, paddingVertical: 10 },
  retryText:   { color: '#fff', fontWeight: '600' },
});
