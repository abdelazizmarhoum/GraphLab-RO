/**
 * screens/MyGraphsScreen.js
 * Modern Precision Lab local graphs list with Create / Import / Publish / Delete.
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import useGraphStore from '../store/graphStore';
import useTheme from '../theme/useTheme';
import {
  getAllGraphs,
  deleteGraph,
  markGraphPublishing,
  markGraphPublished,
  markGraphPublicationFailed,
} from '../db/graphRepository';
import { graphsAPI } from '../utils/api';
import { validateGraph } from '../graph/validate';
import {
  Badge,
  Button,
  Card,
  EmptyState,
} from '../components/ui/Primitives';

export default function MyGraphsScreen({ navigation }) {
  const db = useSQLiteContext();
  const storeLoad = useGraphStore((s) => s.loadGraph);
  const storeNew = useGraphStore((s) => s.newGraph);
  const { colors, radius, typography } = useTheme();

  const [graphs, setGraphs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [publishingId, setPublishingId] = useState(null);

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
    if (item.remoteId) {
      Alert.alert('Déjà publié', 'Une copie publique de ce graphe existe déjà.');
      return;
    }
    if (publishingId) return;

    const validation = validateGraph({
      directed: item.directed,
      weighted: item.weighted,
      vertices: item.vertices,
      edges: item.edges,
    });
    if (!item.name.trim() || !validation.valid) {
      Alert.alert(
        'Graphe invalide',
        [
          !item.name.trim() ? 'Le graphe doit avoir un nom.' : null,
          ...validation.errors,
        ].filter(Boolean).join('\n')
      );
      return;
    }

    setPublishingId(item.id);
    try {
      await markGraphPublishing(db, item.id);
      const { data } = await graphsAPI.publish({
        title: item.name,
        directed: item.directed,
        weighted: item.weighted,
        vertices: item.vertices,
        edges: item.edges,
      });
      await markGraphPublished(db, item.id, data.graph.id);
      await loadList();
      Alert.alert('Publié', 'Le graphe est disponible dans la collection partagée.');
    } catch (error) {
      await markGraphPublicationFailed(db, item.id).catch(() => {});
      await loadList();
      const status = error.response?.status;
      const code = error.response?.data?.code;
      let message = error.response?.data?.message || error.message;
      if (status === 401 || code === 'UNAUTHORIZED') {
        message = 'Votre session a expiré. Reconnectez-vous avant de publier.';
      } else if (code === 'INVALID_INPUT' || status === 400) {
        message = 'Le graphe envoyé est invalide. Vérifiez son nom, ses sommets et ses poids.';
      } else if (status >= 500 || code === 'INTERNAL_ERROR') {
        message = 'Le serveur rencontre une erreur. Le graphe reste enregistré localement.';
      } else if (!error.response) {
        message = 'Serveur inaccessible. Vérifiez la connexion et l’URL du serveur.';
      }
      Alert.alert('Publication impossible', message);
    } finally {
      setPublishingId(null);
    }
  }

  function formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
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
        data={graphs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.headerActions}>
            <Button
              label="Nouveau graphe"
              icon="add-circle-outline"
              size="lg"
              onPress={handleNew}
              style={{ flex: 1 }}
            />
            <Button
              label="Importer"
              icon="code-slash-outline"
              variant="secondary"
              size="lg"
              onPress={handleImport}
            />
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="git-network-outline"
            title="Aucun graphe sauvegardé"
            hint="Créez un graphe sur le tableau blanc interactif ou importez une liste d’arêtes / matrice."
          />
        }
        renderItem={({ item }) => {
          const isPublishing = publishingId === item.id;
          const isPublished = Boolean(item.remoteId);
          const isFailed = item.publicationStatus === 'publication_failed';

          return (
            <TouchableOpacity activeOpacity={0.82} onPress={() => handleOpen(item)}>
              <Card style={styles.card}>
                <View style={styles.cardTop}>
                  <View
                    style={[
                      styles.graphIcon,
                      {
                        backgroundColor: colors.primarySoft,
                        borderColor: colors.primaryBorder,
                        borderRadius: radius.md,
                      },
                    ]}
                  >
                    <Ionicons
                      name={item.directed ? 'arrow-forward-circle-outline' : 'git-compare-outline'}
                      size={20}
                      color={colors.primary}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.h3, { color: colors.text }]} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
                      {item.vertices.length} sommets · {item.edges.length} arêtes · {formatDate(item.updatedAt)}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </View>

                <View style={styles.badgeRow}>
                  <Badge
                    label={item.directed ? 'Orienté' : 'Non orienté'}
                    tone={item.directed ? 'indigo' : 'neutral'}
                  />
                  {item.weighted ? <Badge label="Valué" tone="cyan" /> : null}
                  {isPublished ? (
                    <Badge label="Publié" tone="success" icon="cloud-done-outline" />
                  ) : isFailed ? (
                    <Badge label="Échec pub." tone="warning" icon="alert-circle-outline" />
                  ) : null}
                </View>

                <View style={[styles.cardFooter, { borderTopColor: colors.border }]}>
                  <Button
                    label={
                      isPublishing
                        ? 'Publication…'
                        : isPublished
                          ? 'Publié'
                          : isFailed
                            ? 'Réessayer'
                            : 'Publier'
                    }
                    icon={isPublished ? 'checkmark-done-outline' : 'cloud-upload-outline'}
                    variant={isPublished ? 'ghost' : 'secondary'}
                    size="sm"
                    disabled={isPublished || isPublishing}
                    loading={isPublishing}
                    onPress={() => handlePublish(item)}
                  />
                  <TouchableOpacity
                    style={[
                      styles.deleteIconBtn,
                      {
                        backgroundColor: colors.dangerSoft,
                        borderColor: colors.dangerBorder,
                        borderRadius: radius.sm,
                      },
                    ]}
                    onPress={() => handleDelete(item)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="trash-outline" size={16} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              </Card>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: 16, paddingBottom: 32 },
  headerActions: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  card: {
    marginBottom: 12,
    padding: 14,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  graphIcon: {
    width: 40,
    height: 40,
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
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    marginTop: 12,
    paddingTop: 10,
  },
  deleteIconBtn: {
    width: 34,
    height: 32,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
