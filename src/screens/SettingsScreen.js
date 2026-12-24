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
  Linking,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';

import useTheme from '../theme/useTheme';
import { setThemeMode } from '../db/settingsRepository';
import { clearDraft } from '../db/graphRepository';
import {
  Badge,
  Button,
  Card,
  SectionHeader,
  SegmentedControl,
} from '../components/ui/Primitives';

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const { colors, mode, setMode, radius, typography } = useTheme();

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
          Tous vos graphes sauvegardés sont stockés uniquement sur cet appareil.
        </Text>
        <Button
          label="Effacer le brouillon"
          icon="document-outline"
          variant="outline"
          size="md"
          onPress={handleClearDraft}
        />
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

        <View style={[styles.authorSection, { borderTopColor: colors.border }]}>
          <Text style={[typography.caption, { color: colors.textMuted }]}>Créé par</Text>
          <Text style={[typography.bodyMedium, { color: colors.text, marginTop: 2 }]}>
            Marhoum Abdelaziz
          </Text>
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => Linking.openURL('https://github.com/abdelazizmarhoum')}
            style={[
              styles.githubRow,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
                borderRadius: radius.md,
              },
            ]}
          >
            <Ionicons name="logo-github" size={18} color={colors.text} />
            <Text style={[styles.githubText, { color: colors.primary }]} numberOfLines={1}>
              github.com/abdelazizmarhoum
            </Text>
            <Ionicons name="open-outline" size={15} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  authorSection: {
    borderTopWidth: 1,
    marginTop: 14,
    paddingTop: 12,
  },
  githubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginTop: 10,
  },
  githubText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
});
