/**
 * screens/SettingsScreen.js
 * Modern Precision Lab settings: Appearance (System/Light/Dark), Account, Server URL & Health Check, About.
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';

import useAuthStore from '../store/authStore';
import useTheme from '../theme/useTheme';
import { logout } from '../utils/authService';
import {
  getServerUrl,
  setServerUrl,
  setThemeMode,
} from '../db/settingsRepository';
import { setBaseURL, healthAPI } from '../utils/api';
import {
  Badge,
  Button,
  Card,
  SectionHeader,
  SegmentedControl,
} from '../components/ui/Primitives';

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const user = useAuthStore((s) => s.user);
  const authLogout = useAuthStore((s) => s.logout);
  const { colors, mode, setMode, radius, typography } = useTheme();

  const [serverUrl, setServerUrlState] = useState('');
  const [saved, setSaved] = useState(false);
  const [healthStatus, setHealthStatus] = useState(null); // null | 'checking' | 'ok' | 'error'

  useEffect(() => {
    getServerUrl(db).then(setServerUrlState);
  }, [db]);

  async function handleThemeChange(nextMode) {
    setMode(nextMode);
    try {
      await setThemeMode(db, nextMode);
    } catch {
      // ignore persistence error
    }
  }

  async function handleSaveUrl() {
    const clean = serverUrl.trim().replace(/\/$/, '');
    if (!clean) return;
    await setServerUrl(db, clean);
    setBaseURL(clean);
    setServerUrlState(clean);
    setSaved(true);
    setHealthStatus(null);
    setTimeout(() => setSaved(false), 2000);
  }

  async function handleTestConnection() {
    const clean = serverUrl.trim().replace(/\/$/, '');
    if (clean) {
      setBaseURL(clean);
    }
    setHealthStatus('checking');
    try {
      await healthAPI.check();
      setHealthStatus('ok');
    } catch {
      setHealthStatus('error');
    }
  }

  function handleLogout() {
    Alert.alert(
      'Déconnexion',
      'Voulez-vous vraiment vous déconnecter ? Vos graphes locaux sont conservés.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Déconnecter',
          style: 'destructive',
          onPress: async () => {
            await logout(db);
            authLogout();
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
      {/* Account */}
      <SectionHeader title="Compte" style={{ marginTop: 4 }} />
      <Card>
        {user ? (
          <>
            <View style={styles.profileRow}>
              <View
                style={[
                  styles.avatar,
                  {
                    backgroundColor: colors.primarySoft,
                    borderColor: colors.primaryBorder,
                  },
                ]}
              >
                <Text style={[styles.avatarText, { color: colors.primary }]}>
                  {getInitials(user.name)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[typography.h2, { color: colors.text }]}>{user.name}</Text>
                <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                  {user.email}
                </Text>
              </View>
              <Badge label="Connecté" tone="success" />
            </View>
            <Button
              label="Se déconnecter"
              icon="log-out-outline"
              variant="danger"
              onPress={handleLogout}
              style={{ marginTop: 14 }}
            />
          </>
        ) : (
          <Text style={[typography.body, { color: colors.textSecondary }]}>Non connecté</Text>
        )}
      </Card>

      {/* Appearance */}
      <SectionHeader title="Apparence" />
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

      {/* Server */}
      <SectionHeader
        title="Serveur API"
        right={
          healthStatus === 'ok' ? (
            <Badge label="En ligne" tone="success" icon="checkmark-circle-outline" />
          ) : healthStatus === 'error' ? (
            <Badge label="Injoignable" tone="danger" icon="close-circle-outline" />
          ) : null
        }
      />
      <Card>
        <Text style={[styles.label, { color: colors.textSecondary }]}>URL de l&apos;API</Text>
        <View
          style={[
            styles.inputWrap,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
              borderRadius: radius.md,
            },
          ]}
        >
          <Ionicons name="server-outline" size={16} color={colors.textMuted} />
          <TextInput
            style={[styles.input, { color: colors.text }]}
            value={serverUrl}
            onChangeText={setServerUrlState}
            placeholder="http://192.168.x.x:3000/api"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />
        </View>
        <View style={styles.serverActions}>
          <Button
            label={saved ? 'Sauvegardé' : 'Enregistrer'}
            icon={saved ? 'checkmark' : 'save-outline'}
            onPress={handleSaveUrl}
            style={{ flex: 1 }}
          />
          <Button
            label="Tester"
            icon="pulse-outline"
            variant="secondary"
            loading={healthStatus === 'checking'}
            onPress={handleTestConnection}
          />
        </View>
        <Text style={[typography.caption, { color: colors.textMuted, marginTop: 10 }]}>
          Modifiez cette URL pour pointer vers votre serveur local ou distant.
        </Text>
      </Card>

      {/* About */}
      <SectionHeader title="À propos" />
      <Card>
        <View style={styles.aboutRow}>
          <Text style={[typography.bodyMedium, { color: colors.text }]}>GraphLab RO</Text>
          <Badge label="v1.0.0" tone="indigo" />
        </View>
        <Text style={[typography.body, { color: colors.textSecondary, marginTop: 6 }]}>
          Module Recherche Opérationnelle (4IIR) · Théorie des Graphes &amp; Plus Court Chemin.
        </Text>
        <Text style={[typography.caption, { color: colors.textMuted, marginTop: 6 }]}>
          Tous les algorithmes s&apos;exécutent localement sur l&apos;appareil.
        </Text>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 12,
    gap: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 13,
  },
  serverActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
