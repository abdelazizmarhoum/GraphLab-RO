/**
 * screens/AnalyseScreen.js
 * Analyse des propriétés du graphe — placeholder Phase 3.
 * Implémentation complète en Phase 4.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import useGraphStore from '../store/graphStore';

export default function AnalyseScreen() {
  const graph = useGraphStore((s) => s.graph);
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Analyse</Text>
      <Text style={styles.sub}>
        {graph.vertices.length} sommets · {graph.edges.length} arêtes
      </Text>
      <Text style={styles.sub}>Phase 4 — à implémenter</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f4f8', gap: 8 },
  text: { fontSize: 20, fontWeight: '700', color: '#111827' },
  sub:  { fontSize: 13, color: '#6b7280' },
});
