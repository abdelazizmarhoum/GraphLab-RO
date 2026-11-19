/**
 * screens/MyGraphsScreen.js
 * Liste des graphes locaux — placeholder Phase 2.
 * Implémentation complète en Phase 3.
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function MyGraphsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Mes Graphes</Text>
      <Text style={styles.sub}>Phase 3 — à implémenter</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f4f8' },
  text: { fontSize: 20, fontWeight: '700', color: '#111827' },
  sub:  { fontSize: 13, color: '#6b7280', marginTop: 8 },
});
