/**
 * screens/PdfReportsScreen.js
 * Dedicated PDF Reports Hub — generate a Full All-in-One PDF or individual module PDFs.
 */

import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import useGraphStore from '../store/graphStore';
import useTheme from '../theme/useTheme';
import { exportPdfReport } from '../utils/pdfReports';
import {
  Badge,
  Button,
  Card,
  SectionHeader,
} from '../components/ui/Primitives';
import VertexPicker from '../components/ui/VertexPicker';

export default function PdfReportsScreen() {
  const graph = useGraphStore((s) => s.graph);
  const graphName = useGraphStore((s) => s.graphName);
  const { colors, radius, typography } = useTheme();

  const [source, setSource] = useState(graph.vertices[0] || '');
  const [destination, setDestination] = useState(
    graph.vertices[graph.vertices.length - 1] || ''
  );
  const [generatingType, setGeneratingType] = useState(null);

  const effectiveSource = source && graph.vertices.includes(source)
    ? source
    : (graph.vertices[0] || '');
  const effectiveDest = destination && graph.vertices.includes(destination)
    ? destination
    : (graph.vertices[graph.vertices.length - 1] || '');

  async function handleGenerate(type) {
    if (generatingType) return;
    setGeneratingType(type);
    try {
      await exportPdfReport({
        graph,
        graphName,
        type,
        source: effectiveSource,
        destination: effectiveDest,
      });
    } catch (err) {
      Alert.alert('Erreur PDF', `Impossible de générer le PDF : ${err.message}`);
    } finally {
      setGeneratingType(null);
    }
  }

  const canShortestPath = graph.weighted && graph.vertices.length >= 2;
  const canMst = !graph.directed && graph.weighted && graph.vertices.length >= 1;
  const canFlow = graph.directed && graph.weighted && graph.vertices.length >= 2;
  const canColor = graph.vertices.length > 0 && graph.vertices.length <= 12;

  const individualReports = [
    {
      type: 'analyze',
      title: 'Analyse & Matrices',
      desc: 'Propriétés Ch.1, degrés, eulérien/hamiltonien, DAG/CFC, matrices 0/1 et poids.',
      icon: 'analytics-outline',
      available: graph.vertices.length > 0,
      reason: 'Graphe vide',
    },
    {
      type: 'shortest_path',
      title: 'Plus Court Chemin',
      desc: 'Dijkstra ou Bellman-Ford (tableau cumulatif + somme) + matrice Floyd–Warshall.',
      icon: 'navigate-outline',
      available: canShortestPath,
      reason: 'Requiert graphe valué (≥ 2 sommets)',
    },
    {
      type: 'mst',
      title: 'Arbre Couvrant (Kruskal & Prim)',
      desc: 'Trace complète des arêtes triées, rejets de cycles et poids minimal.',
      icon: 'git-branch-outline',
      available: canMst,
      reason: 'Requiert non orienté & valué',
    },
    {
      type: 'flow',
      title: 'Flot Maximal (Ford–Fulkerson)',
      desc: 'Chemins augmentants, goulots Δ, conservation du flot et coupe minimale.',
      icon: 'water-outline',
      available: canFlow,
      reason: 'Requiert orienté & valué (≥ 2 sommets)',
    },
    {
      type: 'coloring',
      title: 'Coloration exacte',
      desc: 'Graphe coloré en vectoriel, nombre chromatique χ(G) et classes de couleurs.',
      icon: 'color-palette-outline',
      available: canColor,
      reason: 'Limité à 1–12 sommets',
    },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <Text style={[typography.h1, { color: colors.text }]}>Rapports PDF</Text>
        <Badge label="100% Hors ligne" tone="indigo" />
      </View>
      <Text style={[typography.body, { color: colors.textSecondary, marginTop: 4 }]}>
        Exportez un rapport complet ou un module spécifique en PDF imprimable avec le schéma vectoriel du graphe.
      </Text>

      {/* Endpoints for Shortest Path / Max-Flow */}
      {graph.vertices.length >= 2 ? (
        <Card style={{ marginTop: 14 }}>
          <Text style={[typography.bodyMedium, { color: colors.text, marginBottom: 8 }]}>
            Paramètres (Plus court chemin &amp; Flot maximal)
          </Text>
          <VertexPicker
            label="Source (s)"
            vertices={graph.vertices}
            selected={effectiveSource}
            onSelect={setSource}
          />
          <VertexPicker
            label="Destination / Puits (t)"
            vertices={graph.vertices}
            selected={effectiveDest}
            onSelect={setDestination}
            tone="success"
            style={{ marginTop: 10 }}
          />
        </Card>
      ) : null}

      {/* Full All-in-One Report Hero Card */}
      <SectionHeader title="Rapport complet (tout-en-un)" />
      <Card elevated>
        <View style={styles.rowTop}>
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
            <Ionicons name="document-text-outline" size={22} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[typography.h3, { color: colors.text }]}>{graphName}</Text>
            <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
              Inclut le schéma vectoriel + tous les algorithmes applicables à ce graphe.
            </Text>
          </View>
        </View>
        <Button
          label={generatingType === 'full' ? 'Génération du PDF…' : 'Générer le rapport complet (PDF)'}
          icon="download-outline"
          size="lg"
          loading={generatingType === 'full'}
          disabled={graph.vertices.length === 0 || Boolean(generatingType)}
          onPress={() => handleGenerate('full')}
          style={{ marginTop: 14 }}
        />
      </Card>

      {/* Individual Module Reports */}
      <SectionHeader title="Rapports par module" />
      <View style={{ gap: 10 }}>
        {individualReports.map((item) => (
          <Card key={item.type} style={{ padding: 14 }}>
            <View style={styles.rowTop}>
              <View
                style={[
                  styles.iconBox,
                  {
                    backgroundColor: item.available ? colors.accentSoft : colors.surfaceSubtle,
                    borderColor: item.available ? colors.accentBorder : colors.border,
                    borderRadius: radius.md,
                  },
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={19}
                  color={item.available ? colors.accent : colors.textMuted}
                />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.titleLine}>
                  <Text style={[typography.h3, { color: colors.text }]} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Badge
                    label={item.available ? 'Prêt' : item.reason}
                    tone={item.available ? 'success' : 'neutral'}
                  />
                </View>
                <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 3 }]}>
                  {item.desc}
                </Text>
              </View>
            </View>
            <Button
              label={generatingType === item.type ? 'Génération…' : 'Exporter PDF'}
              icon="document-outline"
              variant="secondary"
              size="sm"
              loading={generatingType === item.type}
              disabled={!item.available || Boolean(generatingType)}
              onPress={() => handleGenerate(item.type)}
              style={{ marginTop: 10 }}
            />
          </Card>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    flexWrap: 'wrap',
  },
});
