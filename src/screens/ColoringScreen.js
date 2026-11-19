/**
 * screens/ColoringScreen.js
 * Coloration de graphe / planification d'examens — placeholder Phase 3.
 * Implémentation complète en Phase 6.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function ColoringScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Coloration</Text>
      <Text style={styles.sub}>Phase 6 — à implémenter</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f4f8', gap: 8 },
  text: { fontSize: 20, fontWeight: '700', color: '#111827' },
  sub:  { fontSize: 13, color: '#6b7280' },
});
