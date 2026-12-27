/**
 * screens/MyGraphsScreen.js
 * Bibliothèque locale de graphes (SQLite) — Recherche, filtres, duplication,
 * générateur de graphes, exemples prêts à tester et accès PERT/CPM.
 */

import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  Modal,
  ScrollView,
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
  createGraph as dbCreateGraph,
  deleteGraph,
} from '../db/graphRepository';
import { GRAPH_EXAMPLES } from '../graph/examples';
import {
  generateCompleteGraph,
  generateCycleGraph,
  generateBipartiteGraph,
  generateRandomConnectedWeighted,
  generateRandomDag,
} from '../graph/generator';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  SectionHeader,
} from '../components/ui/Primitives';

const FILTERS = [
  { key: 'all',        label: 'Tous' },
  { key: 'directed',   label: 'Orienté' },
  { key: 'undirected', label: 'Non orienté' },
  { key: 'weighted',   label: 'Valué' },
];

export default function MyGraphsScreen({ navigation }) {
  const db = useSQLiteContext();
  const storeLoad = useGraphStore((s) => s.loadGraph);
  const storeNew = useGraphStore((s) => s.newGraph);
  const { colors, radius, typography } = useTheme();

  const [graphs, setGraphs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [showExamplesModal, setShowExamplesModal] = useState(false);
  const [showGeneratorModal, setShowGeneratorModal] = useState(false);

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

  const filteredGraphs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return graphs.filter((g) => {
      if (q && !g.name.toLowerCase().includes(q)) return false;
      if (filter === 'directed' && !g.directed) return false;
      if (filter === 'undirected' && g.directed) return false;
      if (filter === 'weighted' && !g.weighted) return false;
      return true;
    });
  }, [graphs, search, filter]);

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
    setShowExamplesModal(false);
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

  function handleGenerate(genResult) {
    setShowGeneratorModal(false);
    storeLoad(genResult.graph, genResult.name, null);
    navigation.navigate('Éditeur');
  }

  async function handleDuplicate(item) {
    try {
      await dbCreateGraph(db, {
        name: `${item.name} (copie)`,
        directed: item.directed,
        weighted: item.weighted,
        vertices: item.vertices,
        edges: item.edges,
      });
      loadList();
    } catch (err) {
      Alert.alert('Erreur', 'Impossible de dupliquer : ' + err.message);
    }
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
        data={filteredGraphs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View>
            {/* Primary Actions */}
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

            {/* Quick Tools Strip: Generator, Examples, PERT/CPM */}
            <View style={styles.quickTools}>
              <TouchableOpacity
                style={[
                  styles.quickChip,
                  { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md },
                ]}
                onPress={() => setShowGeneratorModal(true)}
              >
                <Ionicons name="sparkles-outline" size={16} color={colors.primary} />
                <Text style={[styles.quickChipText, { color: colors.text }]}>Générer</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.quickChip,
                  { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md },
                ]}
                onPress={() => setShowExamplesModal(true)}
              >
                <Ionicons name="library-outline" size={16} color={colors.accent} />
                <Text style={[styles.quickChipText, { color: colors.text }]}>Exemples</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.quickChip,
                  { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md },
                ]}
                onPress={() => navigation.navigate('PertCpm')}
              >
                <Ionicons name="calendar-outline" size={16} color={colors.success} />
                <Text style={[styles.quickChipText, { color: colors.text }]}>PERT / CPM</Text>
              </TouchableOpacity>
            </View>

            {/* Search & Filters (shown when user has saved graphs) */}
            {graphs.length > 0 ? (
              <View style={styles.searchSection}>
                <View
                  style={[
                    styles.searchWrap,
                    { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md },
                  ]}
                >
                  <Ionicons name="search-outline" size={16} color={colors.textMuted} />
                  <TextInput
                    style={[styles.searchInput, { color: colors.text }]}
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Rechercher un graphe…"
                    placeholderTextColor={colors.textMuted}
                  />
                  {search ? (
                    <TouchableOpacity onPress={() => setSearch('')}>
                      <Ionicons name="close-circle" size={16} color={colors.textMuted} />
                    </TouchableOpacity>
                  ) : null}
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.filterRow}
                >
                  {FILTERS.map((f) => {
                    const active = filter === f.key;
                    return (
                      <TouchableOpacity
                        key={f.key}
                        onPress={() => setFilter(f.key)}
                        style={[
                          styles.filterPill,
                          {
                            backgroundColor: active ? colors.primarySoft : colors.surface,
                            borderColor: active ? colors.primaryBorder : colors.border,
                            borderRadius: radius.pill,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.filterText,
                            { color: active ? colors.primary : colors.textSecondary },
                          ]}
                        >
                          {f.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          graphs.length > 0 ? (
            <EmptyState
              icon="search-outline"
              title="Aucun résultat"
              hint="Aucun graphe sauvegardé ne correspond à votre recherche ou filtre."
            />
          ) : (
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
                        <Ionicons name={example.icon} size={20} color={colors.accent} />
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
          )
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
                <View style={styles.cardIcons}>
                  <TouchableOpacity
                    style={[
                      styles.iconActionBtn,
                      {
                        backgroundColor: colors.surfaceSubtle,
                        borderColor: colors.border,
                        borderRadius: radius.sm,
                      },
                    ]}
                    onPress={() => handleDuplicate(item)}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  >
                    <Ionicons name="copy-outline" size={15} color={colors.textSecondary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.iconActionBtn,
                      {
                        backgroundColor: colors.dangerSoft,
                        borderColor: colors.dangerBorder,
                        borderRadius: radius.sm,
                      },
                    ]}
                    onPress={() => handleDelete(item)}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  >
                    <Ionicons name="trash-outline" size={15} color={colors.danger} />
                  </TouchableOpacity>
                </View>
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

      {/* Modal: Smart Graph Generator */}
      <Modal
        visible={showGeneratorModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowGeneratorModal(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: colors.backdrop }]}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[styles.modalHandle, { backgroundColor: colors.borderStrong }]} />
            <Text style={[typography.h2, { color: colors.text, marginBottom: 12 }]}>
              Générer un graphe
            </Text>
            <View style={{ gap: 8 }}>
              <Button
                label="Complet K5 (non orienté)"
                icon="shapes-outline"
                variant="secondary"
                onPress={() => handleGenerate(generateCompleteGraph(5, false))}
              />
              <Button
                label="Cycle C6 (non orienté)"
                icon="ellipse-outline"
                variant="secondary"
                onPress={() => handleGenerate(generateCycleGraph(6, false, false))}
              />
              <Button
                label="Biparti K3,3"
                icon="git-compare-outline"
                variant="secondary"
                onPress={() => handleGenerate(generateBipartiteGraph(3, 3))}
              />
              <Button
                label="Aléatoire connexe valué (6 sommets)"
                icon="shuffle-outline"
                variant="secondary"
                onPress={() => handleGenerate(generateRandomConnectedWeighted(6))}
              />
              <Button
                label="DAG valué (6 sommets — Flot / Topo)"
                icon="git-network-outline"
                variant="secondary"
                onPress={() => handleGenerate(generateRandomDag(6, true))}
              />
            </View>
            <Button
              label="Fermer"
              variant="ghost"
              onPress={() => setShowGeneratorModal(false)}
              style={{ marginTop: 10 }}
            />
          </View>
        </View>
      </Modal>

      {/* Modal: Always-Accessible Examples */}
      <Modal
        visible={showExamplesModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowExamplesModal(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: colors.backdrop }]}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surface, borderColor: colors.border, maxHeight: '80%' }]}>
            <View style={[styles.modalHandle, { backgroundColor: colors.borderStrong }]} />
            <Text style={[typography.h2, { color: colors.text, marginBottom: 12 }]}>
              Exemples prêts à tester
            </Text>
            <ScrollView showsVerticalScrollIndicator={false}>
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
                        <Ionicons name={example.icon} size={18} color={colors.accent} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[typography.h3, { color: colors.text }]} numberOfLines={1}>
                          {example.name}
                        </Text>
                        <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                          {example.description}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                    </View>
                  </Card>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Button
              label="Fermer"
              variant="ghost"
              onPress={() => setShowExamplesModal(false)}
              style={{ marginTop: 6 }}
            />
          </View>
        </View>
      </Modal>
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
    marginBottom: 10,
  },
  quickTools: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  quickChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    paddingVertical: 9,
    paddingHorizontal: 8,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  searchSection: {
    marginBottom: 12,
    gap: 8,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 9,
    fontSize: 13,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
  },
  filterPill: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
  },
  card: {
    marginBottom: 10,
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
  cardIcons: {
    flexDirection: 'row',
    gap: 6,
  },
  iconActionBtn: {
    width: 32,
    height: 32,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    padding: 20,
    paddingBottom: 28,
  },
  modalHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
});
