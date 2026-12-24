/**
 * screens/CollectionScreen.js
 * Paginated public graph gallery — Modern Precision Lab styled.
 */

import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { createGraph, getAllGraphs } from '../db/graphRepository';
import { graphsAPI, healthAPI } from '../utils/api';
import useTheme from '../theme/useTheme';
import {
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
} from '../components/ui/Primitives';

const PAGE_SIZE = 20;

export default function CollectionScreen() {
  const db = useSQLiteContext();
  const { colors, radius, typography } = useTheme();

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
      setItems((current) => (nextOffset === 0 ? data.items : [...current, ...data.items]));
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

  useFocusEffect(
    useCallback(() => {
      fetchGraphs();
    }, [fetchGraphs])
  );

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
        onRefresh={() => fetchGraphs()}
        refreshing={loading}
        onEndReached={() => {
          if (!loadingMore && offset + PAGE_SIZE < total) {
            fetchGraphs(offset + PAGE_SIZE);
          }
        }}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            {networkState === 'unavailable' ? (
              <Banner
                tone="warning"
                title="Serveur indisponible"
                message={error || 'Touchez pour réessayer la connexion.'}
                onPress={() => {
                  checkHealth();
                  fetchGraphs();
                }}
                style={{ marginBottom: 12 }}
              />
            ) : null}
            <View style={styles.titleRow}>
              <Text style={[typography.h2, { color: colors.text }]}>Galerie publique</Text>
              <Badge label={`${total} graphe${total > 1 ? 's' : ''}`} tone="indigo" />
            </View>
          </View>
        }
        ListFooterComponent={
          loadingMore ? <ActivityIndicator color={colors.primary} style={{ marginVertical: 12 }} /> : null
        }
        ListEmptyComponent={
          <EmptyState
            icon="albums-outline"
            title="Aucun graphe publié"
            hint="Les graphes locaux restent dans Mes Graphes. Utilisez le bouton Publier pour partager un graphe dans cette collection."
          />
        }
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <View style={styles.cardTop}>
              <View
                style={[
                  styles.iconBox,
                  {
                    backgroundColor: colors.accentSoft,
                    borderColor: colors.accentBorder,
                    borderRadius: radius.md,
                  },
                ]}
              >
                <Ionicons name="globe-outline" size={18} color={colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[typography.h3, { color: colors.text }]} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
                  Par {item.author_name} · {item.vertices.length} sommets · {item.edges.length} arêtes
                </Text>
              </View>
            </View>

            <View style={styles.badgeRow}>
              <Badge
                label={item.directed ? 'Orienté' : 'Non orienté'}
                tone={item.directed ? 'indigo' : 'neutral'}
              />
              {item.weighted ? <Badge label="Valué" tone="cyan" /> : null}
            </View>

            <Button
              label="Importer dans Mes Graphes"
              icon="download-outline"
              variant="secondary"
              size="sm"
              onPress={() => importGraph(item)}
              style={{ marginTop: 12 }}
            />
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, paddingBottom: 32 },
  headerWrap: { marginBottom: 14 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  card: { marginBottom: 12, padding: 14 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: {
    width: 38,
    height: 38,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
});
