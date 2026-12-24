/**
 * screens/SettingsScreen.js
 * Paramètres locaux : Apparence (Système / Clair / Sombre), Stockage local, À propos.
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import useTheme from '../theme/useTheme';
import { setThemeMode } from '../db/settingsRepository';
import { clearDraft } from '../db/graphRepository';
import { clearHistory } from '../db/historyRepository';
import {
  Badge,
  Button,
  Card,
  SectionHeader,
  SegmentedControl,
} from '../components/ui/Primitives';

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const { colors, mode, setMode, typography } = useTheme();

  async function handleThemeChange(nextMode) {
    setMode(nextMode);
    try {
      await setThemeMode(db, nextMode);
    } catch {
      // ignore persistence error
    }
  }

  function handleClearDraft() {
    Alert.alert(
      'Effacer le brouillon',
      'Supprimer le brouillon auto-enregistré de l’éditeur ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Effacer',
          style: 'destructive',
          onPress: async () => {
            await clearDraft(db);
            Alert.alert('Brouillon effacé', 'Le brouillon local a été supprimé.');
          },
        },
      ]
    );
  }

  function handleClearHistory() {
    Alert.alert(
      'Vider l’historique',
      'Supprimer tout l’historique local des calculs ? Vos graphes sauvegardés sont conservés.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Vider',
          style: 'destructive',
          onPress: async () => {
            await clearHistory(db);
            Alert.alert('Historique vidé', 'L’historique local a été supprimé.');
          },
        },
      ]
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={styles.content}
    >
      {/* Appearance */}
      <SectionHeader title="Apparence" style={{ marginTop: 4 }} />
      <Card>
        <Text style={[typography.bodyMedium, { color: colors.text, marginBottom: 10 }]}>
          Thème de l&apos;interface
        </Text>
        <SegmentedControl
          value={mode}
          onChange={handleThemeChange}
          options={[
            { value: 'system', label: 'Système', icon: 'phone-portrait-outline' },
            { value: 'light',  label: 'Clair',   icon: 'sunny-outline' },
            { value: 'dark',   label: 'Sombre',  icon: 'moon-outline' },
          ]}
        />
        <Text style={[typography.caption, { color: colors.textMuted, marginTop: 10 }]}>
          Le canvas Cytoscape et tous les tableaux s’adaptent automatiquement au thème choisi.
        </Text>
      </Card>

      {/* Local Storage */}
      <SectionHeader title="Stockage local (SQLite)" />
      <Card>
        <Text style={[typography.body, { color: colors.textSecondary, marginBottom: 12 }]}>
          Tous vos graphes et calculs sont stockés uniquement sur cet appareil.
        </Text>
        <View style={styles.actionRow}>
          <Button
            label="Effacer brouillon"
            icon="document-outline"
            variant="outline"
            size="sm"
            onPress={handleClearDraft}
            style={{ flex: 1 }}
          />
          <Button
            label="Vider l'historique"
            icon="trash-outline"
            variant="danger"
            size="sm"
            onPress={handleClearHistory}
            style={{ flex: 1 }}
          />
        </View>
      </Card>

      {/* About */}
      <SectionHeader title="À propos" />
      <Card>
        <View style={styles.aboutRow}>
          <Text style={[typography.bodyMedium, { color: colors.text }]}>GraphLab RO</Text>
          <Badge label="100% Local · v1.0.0" tone="indigo" />
        </View>
        <Text style={[typography.body, { color: colors.textSecondary, marginTop: 6 }]}>
          Laboratoire personnel de Recherche Opérationnelle · Théorie des Graphes &amp; Plus Court Chemin.
        </Text>
        <Text style={[typography.caption, { color: colors.textMuted, marginTop: 6 }]}>
          Tous les algorithmes et sauvegardes fonctionnent localement sur votre appareil.
        </Text>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
