/**
 * screens/SettingsScreen.js
 * Paramètres : URL du serveur, session, déconnexion, à propos.
 */

import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ScrollView,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import useAuthStore from '../store/authStore';
import { logout }   from '../utils/authService';
import { getServerUrl, setServerUrl } from '../db/settingsRepository';
import { setBaseURL } from '../utils/api';

export default function SettingsScreen() {
  const db          = useSQLiteContext();
  const user        = useAuthStore((s) => s.user);
  const authLogout  = useAuthStore((s) => s.logout);

  const [serverUrl, setServerUrlState] = useState('');
  const [saved, setSaved]              = useState(false);

  useEffect(() => {
    getServerUrl(db).then(setServerUrlState);
  }, []);

  async function handleSaveUrl() {
    if (!serverUrl.trim()) return;
    await setServerUrl(db, serverUrl.trim());
    setBaseURL(serverUrl.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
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
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.sectionTitle}>Compte</Text>

      {user ? (
        <View style={styles.card}>
          <Text style={styles.userName}>{user.name}</Text>
          <Text style={styles.userEmail}>{user.email}</Text>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Text style={styles.logoutText}>Se déconnecter</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.meta}>Non connecté</Text>
        </View>
      )}

      <Text style={styles.sectionTitle}>Serveur</Text>
      <View style={styles.card}>
        <Text style={styles.label}>URL de l&apos;API</Text>
        <TextInput
          style={styles.input}
          value={serverUrl}
          onChangeText={setServerUrlState}
          placeholder="http://192.168.x.x:3000/api"
          placeholderTextColor="#aaa"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
        <TouchableOpacity style={styles.saveButton} onPress={handleSaveUrl}>
          <Text style={styles.saveText}>{saved ? '✓ Sauvegardé' : 'Enregistrer'}</Text>
        </TouchableOpacity>
        <Text style={styles.hint}>
          Modifiez cette URL pour pointer vers votre serveur local ou distant.
        </Text>
      </View>

      <Text style={styles.sectionTitle}>À propos</Text>
      <View style={styles.card}>
        <Text style={styles.meta}>GraphLab RO — Version 1.0.0</Text>
        <Text style={styles.meta}>Module Recherche Opérationnelle (4IIR)</Text>
        <Text style={styles.meta}>Théorie des Graphes · Plus Court Chemin</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#f0f4f8' },
  content:      { padding: 16, paddingBottom: 40 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: '#6b7280', textTransform: 'uppercase', letterSpacing: 0.8, marginTop: 24, marginBottom: 8, marginLeft: 4 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  userName:     { fontSize: 17, fontWeight: '700', color: '#111827' },
  userEmail:    { fontSize: 14, color: '#6b7280', marginTop: 2, marginBottom: 16 },
  logoutButton: { backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca', borderRadius: 8, paddingVertical: 10, alignItems: 'center' },
  logoutText:   { color: '#dc2626', fontWeight: '600', fontSize: 15 },
  label:        { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
    backgroundColor: '#f9fafb',
    marginBottom: 10,
  },
  saveButton:   { backgroundColor: '#1a56db', borderRadius: 8, paddingVertical: 10, alignItems: 'center', marginBottom: 10 },
  saveText:     { color: '#fff', fontWeight: '600', fontSize: 14 },
  hint:         { fontSize: 12, color: '#9ca3af', lineHeight: 17 },
  meta:         { fontSize: 14, color: '#6b7280', marginBottom: 4 },
});
