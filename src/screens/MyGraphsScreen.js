/**
 * screens/MyGraphsScreen.js
 * Liste des graphes locaux (SQLite) — Créer / Importer / Ouvrir / Supprimer.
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
import { getAllGraphs, deleteGraph } from '../db/graphRepository';
import { GRAPH_EXAMPLES } from '../graph/examples';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  SectionHeader,
} from '../components/ui/Primitives';

export default function MyGraphsScreen({ navigation }) {
  const db = useSQLiteContext();
  const storeLoad = useGraphStore((s) => s.loadGraph);
  const storeNew = useGraphStore((s) => s.newGraph);
  const { colors, radius, typography } = useTheme();

  const [graphs, setGraphs] = useState([]);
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

  function handleOpenExample(example) {
    storeLoad(
      {
        directed: example.graph.directed,
        weighted: example.graph.weighted,
        vertices: [...example.graph.vertices],
        edges: example.graph.edges.map((e) => ({ ...e })),
      },
      example.name,
      null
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
          <View>
            <EmptyState
              icon="git-network-outline"
              title="Aucun graphe sauvegardé"
              hint="Créez votre propre graphe ou essayez l’un des exemples ci-dessous pour découvrir les algorithmes."
            />
            <SectionHeader title="Exemples prêts à tester" style={{ marginTop: 4 }} />
            {GRAPH_EXAMPLES.map((example) => (
              <TouchableOpacity
                key={example.id}
                activeOpacity={0.82}
                onPress={() => handleOpenExample(example)}
              >
                <Card style={styles.card}>
                  <View style={styles.cardTop}>
                    <View
                      style={[
                        styles.graphIcon,
                        {
                          backgroundColor: colors.accentSoft,
                          borderColor: colors.accentBorder,
                          borderRadius: radius.md,
                        },
                      ]}
                    >
                      <Ionicons
                        name={example.icon}
                        size={20}
                        color={colors.accent}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[typography.h3, { color: colors.text }]} numberOfLines={1}>
                        {example.name}
                      </Text>
                      <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                        {example.description}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  </View>

                  <View style={styles.badgeRow}>
                    <Badge
                      label={example.graph.directed ? 'Orienté' : 'Non orienté'}
                      tone={example.graph.directed ? 'indigo' : 'neutral'}
                    />
                    <Badge
                      label={example.graph.weighted ? 'Valué' : 'Non valué'}
                      tone={example.graph.weighted ? 'cyan' : 'neutral'}
                    />
                    <Badge
                      label={`${example.graph.vertices.length} sommets · ${example.graph.edges.length} arêtes`}
                      tone="neutral"
                    />
                  </View>
                </Card>
              </TouchableOpacity>
            ))}
          </View>
        }
        renderItem={({ item }) => (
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

              <View style={styles.badgeRow}>
                <Badge
                  label={item.directed ? 'Orienté' : 'Non orienté'}
                  tone={item.directed ? 'indigo' : 'neutral'}
                />
                {item.weighted ? <Badge label="Valué" tone="cyan" /> : null}
              </View>
            </Card>
          </TouchableOpacity>
        )}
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
  deleteIconBtn: {
    width: 34,
    height: 32,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
