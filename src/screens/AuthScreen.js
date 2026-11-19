/**
 * screens/AuthScreen.js
 * Écran d'authentification : inscription / connexion.
 *
 * Flux :
 *   - L'utilisateur choisit entre "Connexion" et "Inscription".
 *   - En cas de succès, authStore.login() est appelé et la navigation
 *     bascule automatiquement vers les onglets principaux.
 *   - En cas d'erreur réseau, un message explicite est affiché ;
 *     l'historique local reste accessible.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
  Alert,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import useAuthStore from '../store/authStore';
import { login, register } from '../utils/authService';

export default function AuthScreen() {
  const db = useSQLiteContext();
  const authLogin = useAuthStore((s) => s.login);

  const [mode, setMode]           = useState('login');   // 'login' | 'register'
  const [email, setEmail]         = useState('');
  const [password, setPassword]   = useState('');
  const [name, setName]           = useState('');
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');

  const isRegister = mode === 'register';

  function resetForm() {
    setEmail('');
    setPassword('');
    setName('');
    setError('');
  }

  function switchMode() {
    setMode(isRegister ? 'login' : 'register');
    resetForm();
  }

  async function handleSubmit() {
    setError('');

    // Validation locale
    if (!email.trim() || !password.trim()) {
      setError('Veuillez remplir tous les champs obligatoires.');
      return;
    }
    if (isRegister && !name.trim()) {
      setError('Le prénom/nom est obligatoire pour l\'inscription.');
      return;
    }
    if (password.length < 6) {
      setError('Le mot de passe doit comporter au moins 6 caractères.');
      return;
    }

    setLoading(true);
    try {
      let user, token;
      if (isRegister) {
        ({ user, token } = await register(db, email.trim(), password, name.trim()));
      } else {
        ({ user, token } = await login(db, email.trim(), password));
      }
      authLogin(user, token);
      // La navigation est gérée dans le root navigator (App.js) qui écoute
      // isAuthenticated depuis authStore.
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
        setError('Serveur inaccessible. Vérifiez votre connexion ou les paramètres.');
      } else {
        setError('Une erreur inattendue s\'est produite. Réessayez.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {/* En-tête */}
        <View style={styles.header}>
          <Text style={styles.appName}>GraphLab RO</Text>
          <Text style={styles.appSubtitle}>Recherche Opérationnelle</Text>
        </View>

        {/* Carte formulaire */}
        <View style={styles.card}>
          <Text style={styles.title}>
            {isRegister ? 'Créer un compte' : 'Se connecter'}
          </Text>

          {/* Champ Nom (inscription seulement) */}
          {isRegister && (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Prénom et nom</Text>
              <TextInput
                style={styles.input}
                placeholder="Mohamed Dupont"
                placeholderTextColor="#aaa"
                autoCapitalize="words"
                autoCorrect={false}
                value={name}
                onChangeText={setName}
                editable={!loading}
              />
            </View>
          )}

          {/* Champ Email */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="email@exemple.com"
              placeholderTextColor="#aaa"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={setEmail}
              editable={!loading}
            />
          </View>

          {/* Champ Mot de passe */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Mot de passe</Text>
            <TextInput
              style={styles.input}
              placeholder="6 caractères minimum"
              placeholderTextColor="#aaa"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              value={password}
              onChangeText={setPassword}
              editable={!loading}
              onSubmitEditing={handleSubmit}
            />
          </View>

          {/* Message d'erreur */}
          {!!error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Bouton principal */}
          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>
                {isRegister ? 'Créer le compte' : 'Se connecter'}
              </Text>
            )}
          </TouchableOpacity>

          {/* Bascule connexion / inscription */}
          <TouchableOpacity style={styles.switchRow} onPress={switchMode} disabled={loading}>
            <Text style={styles.switchText}>
              {isRegister
                ? 'Déjà un compte ? '
                : 'Pas encore de compte ? '}
              <Text style={styles.switchLink}>
                {isRegister ? 'Se connecter' : 'S\'inscrire'}
              </Text>
            </Text>
          </TouchableOpacity>
        </View>

        {/* Note hors-ligne */}
        <Text style={styles.offlineNote}>
          Les calculs et l'historique fonctionnent sans réseau.{'\n'}
          La connexion est requise uniquement pour la galerie partagée.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#f0f4f8' },

  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },

  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  appName: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1a56db',
    letterSpacing: 0.5,
  },
  appSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },

  card: {
    backgroundColor: '#fff',
    width: '100%',
    maxWidth: 400,
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },

  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 20,
    textAlign: 'center',
  },

  fieldGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#111827',
    backgroundColor: '#f9fafb',
  },

  errorBox: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 13,
    lineHeight: 18,
  },

  button: {
    backgroundColor: '#1a56db',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  buttonDisabled: {
    backgroundColor: '#93c5fd',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },

  switchRow: {
    alignItems: 'center',
  },
  switchText: {
    fontSize: 14,
    color: '#6b7280',
  },
  switchLink: {
    color: '#1a56db',
    fontWeight: '600',
  },

  offlineNote: {
    marginTop: 24,
    fontSize: 12,
    color: '#9ca3af',
    textAlign: 'center',
    lineHeight: 18,
  },
});
