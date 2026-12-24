/**
 * screens/AuthScreen.js
 * Modern Precision Lab authentication screen (Login / Register + Server URL config).
 */

import React, { useEffect, useState } from 'react';
import {
  Alert,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Modal,
  ScrollView,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';

import useAuthStore from '../store/authStore';
import useTheme from '../theme/useTheme';
import { login, register } from '../utils/authService';
import { getServerUrl, setServerUrl } from '../db/settingsRepository';
import { setBaseURL } from '../utils/api';
import {
  Banner,
  Button,
  Card,
  SegmentedControl,
} from '../components/ui/Primitives';

export default function AuthScreen() {
  const db = useSQLiteContext();
  const authLogin = useAuthStore((s) => s.login);
  const { colors, radius, typography } = useTheme();

  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [serverUrl, setServerUrlState] = useState('');
  const [serverUrlInput, setServerUrlInput] = useState('');
  const [showServerModal, setShowServerModal] = useState(false);

  const isRegister = mode === 'register';

  useEffect(() => {
    getServerUrl(db)
      .then((url) => {
        setServerUrlState(url);
        setServerUrlInput(url);
        setBaseURL(url);
      })
      .catch((loadError) => {
        setError(`Impossible de charger l'URL du serveur : ${loadError.message}`);
      });
  }, [db]);

  function openServerSettings() {
    setServerUrlInput(serverUrl);
    setShowServerModal(true);
  }

  async function saveServerSettings() {
    const url = serverUrlInput.trim().replace(/\/$/, '');
    if (!/^https?:\/\/.+/i.test(url)) {
      setError('L’URL doit commencer par http:// ou https://.');
      return;
    }

    try {
      await setServerUrl(db, url);
      setBaseURL(url);
      setServerUrlState(url);
      setShowServerModal(false);
      setError('');
    } catch (saveError) {
      Alert.alert('Erreur', `Impossible d'enregistrer l'URL : ${saveError.message}`);
    }
  }

  function handleModeChange(nextMode) {
    setMode(nextMode);
    setError('');
  }

  async function handleSubmit() {
    setError('');

    if (!email.trim() || !password.trim()) {
      setError('Veuillez remplir tous les champs obligatoires.');
      return;
    }
    if (isRegister && !name.trim()) {
      setError("Le prénom et nom sont obligatoires pour l'inscription.");
      return;
    }
    if (password.length < 6) {
      setError('Le mot de passe doit comporter au moins 6 caractères.');
      return;
    }

    setLoading(true);
    try {
      let user;
      let token;
      if (isRegister) {
        ({ user, token } = await register(db, email.trim(), password, name.trim()));
      } else {
        ({ user, token } = await login(db, email.trim(), password));
      }
      authLogin(user, token);
    } catch (err) {
      const code = err.response?.data?.code;
      const serverMsg = err.response?.data?.message;

      if (code === 'INVALID_CREDENTIALS') {
        setError('Email ou mot de passe incorrect.');
      } else if (code === 'EMAIL_TAKEN') {
        setError('Cet email est déjà utilisé. Essayez de vous connecter.');
      } else if (code === 'INVALID_INPUT') {
        setError(serverMsg || 'Données invalides.');
      } else if (!err.response) {
        setError('Serveur inaccessible. Vérifiez votre connexion ou l’URL du serveur.');
      } else {
        setError("Une erreur inattendue s'est produite. Réessayez.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {/* Brand Header */}
        <View style={styles.header}>
          <View
            style={[
              styles.logoBox,
              {
                backgroundColor: colors.primarySoft,
                borderColor: colors.primaryBorder,
                borderRadius: radius.lg,
              },
            ]}
          >
            <Ionicons name="git-network" size={30} color={colors.primary} />
          </View>
          <Text style={[typography.display, { color: colors.text }]}>GraphLab RO</Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: 4 }]}>
            Laboratoire de Recherche Opérationnelle
          </Text>
        </View>

        {/* Auth Card */}
        <Card elevated style={styles.card}>
          <SegmentedControl
            value={mode}
            onChange={handleModeChange}
            options={[
              { value: 'login', label: 'Connexion', icon: 'log-in-outline' },
              { value: 'register', label: 'Inscription', icon: 'person-add-outline' },
            ]}
            style={{ marginBottom: 18 }}
          />

          {isRegister && (
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Prénom et nom</Text>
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
                <Ionicons name="person-outline" size={17} color={colors.textMuted} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="Mohamed Dupont"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="words"
                  autoCorrect={false}
                  value={name}
                  onChangeText={setName}
                  editable={!loading}
                />
              </View>
            </View>
          )}

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Email</Text>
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
              <Ionicons name="mail-outline" size={17} color={colors.textMuted} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="email@exemple.com"
                placeholderTextColor={colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
                editable={!loading}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Mot de passe</Text>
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
              <Ionicons name="lock-closed-outline" size={17} color={colors.textMuted} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="6 caractères minimum"
                placeholderTextColor={colors.textMuted}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                value={password}
                onChangeText={setPassword}
                editable={!loading}
                onSubmitEditing={handleSubmit}
              />
            </View>
          </View>

          {!!error && (
            <Banner tone="danger" message={error} style={{ marginBottom: 14 }} />
          )}

          <Button
            label={isRegister ? 'Créer le compte' : 'Se connecter'}
            icon={isRegister ? 'checkmark-circle-outline' : 'arrow-forward-outline'}
            size="lg"
            loading={loading}
            onPress={handleSubmit}
          />

          {/* Server pill */}
          <TouchableOpacity
            style={[
              styles.serverRow,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
                borderRadius: radius.md,
              },
            ]}
            onPress={openServerSettings}
            disabled={loading}
            activeOpacity={0.75}
          >
            <Ionicons name="server-outline" size={16} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.serverTitle, { color: colors.textSecondary }]}>
                Serveur API
              </Text>
              <Text
                style={[styles.serverUrl, { color: colors.textMuted }]}
                numberOfLines={1}
              >
                {serverUrl || 'Chargement…'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </Card>

        {/* Offline info */}
        <View style={styles.offlineWrap}>
          <Ionicons name="cloud-offline-outline" size={14} color={colors.textMuted} />
          <Text style={[styles.offlineNote, { color: colors.textMuted }]}>
            Calculs et historique disponibles hors ligne · Serveur requis pour la galerie partagée
          </Text>
        </View>
      </ScrollView>

      {/* Server Config Modal */}
      <Modal
        visible={showServerModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowServerModal(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: colors.backdrop }]}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={[styles.modalHandle, { backgroundColor: colors.borderStrong }]} />
            <Text style={[typography.h2, { color: colors.text }]}>URL du serveur API</Text>
            <Text style={[typography.body, { color: colors.textSecondary, marginTop: 4, marginBottom: 14 }]}>
              Sur téléphone physique, utilisez l’adresse IP locale de votre PC (ex. 192.168.1.10).
            </Text>
            <View
              style={[
                styles.inputWrap,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  marginBottom: 16,
                },
              ]}
            >
              <Ionicons name="globe-outline" size={17} color={colors.textMuted} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                value={serverUrlInput}
                onChangeText={setServerUrlInput}
                placeholder="http://192.168.1.10:3000/api"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
              />
            </View>
            <Button label="Enregistrer" icon="checkmark" size="lg" onPress={saveServerSettings} />
            <Button
              label="Annuler"
              variant="ghost"
              onPress={() => setShowServerModal(false)}
              style={{ marginTop: 6 }}
            />
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoBox: {
    width: 60,
    height: 60,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    padding: 20,
  },
  fieldGroup: {
    marginBottom: 14,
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
    gap: 10,
  },
  input: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 14,
  },
  serverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 16,
    padding: 10,
    borderWidth: 1,
  },
  serverTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  serverUrl: {
    fontSize: 11,
    marginTop: 1,
  },
  offlineWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 20,
    paddingHorizontal: 16,
    maxWidth: 400,
  },
  offlineNote: {
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
    flex: 1,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalCard: {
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
