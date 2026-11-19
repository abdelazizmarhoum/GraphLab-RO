/**
 * navigation/AppNavigator.js
 * Navigateur racine de l'application.
 *
 * Structure :
 *   Si non authentifié → AuthStack (AuthScreen)
 *   Si authentifié     → MainTabs
 *                          ├─ GraphsTab  (MyGraphsScreen — pile)
 *                          ├─ Collection (CollectionScreen)
 *                          ├─ Historique (HistoryScreen)
 *                          └─ Paramètres (SettingsScreen)
 *
 * La bascule Auth ↔ MainTabs est pilotée par authStore.isAuthenticated,
 * sans aucune navigation impérative.
 */

import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';

import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import useAuthStore from '../store/authStore';

import AuthScreen       from '../screens/AuthScreen';
import MyGraphsScreen   from '../screens/MyGraphsScreen';
import CollectionScreen from '../screens/CollectionScreen';
import HistoryScreen    from '../screens/HistoryScreen';
import SettingsScreen   from '../screens/SettingsScreen';

const AuthStack = createStackNavigator();
const MainTab   = createBottomTabNavigator();

// ── Pile Auth ─────────────────────────────────────────────────────────────────
function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Auth" component={AuthScreen} />
    </AuthStack.Navigator>
  );
}

// ── Icônes texte minimalistes (pas de lib d'icônes en Phase 2) ───────────────
const TAB_ICONS = {
  Graphes:     '◈',
  Collection:  '⊞',
  Historique:  '⏱',
  Paramètres:  '⚙',
};

// ── Onglets principaux ────────────────────────────────────────────────────────
function MainTabNavigator() {
  return (
    <MainTab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color }) => (
          <Text style={{ fontSize: 20, color }}>{TAB_ICONS[route.name] ?? '•'}</Text>
        ),
        tabBarActiveTintColor:   '#1a56db',
        tabBarInactiveTintColor: '#9ca3af',
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopColor: '#e5e7eb',
          height: 60,
          paddingBottom: 8,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        headerStyle:      { backgroundColor: '#fff', shadowColor: 'transparent', elevation: 0 },
        headerTitleStyle: { fontSize: 18, fontWeight: '700', color: '#111827' },
        headerTintColor:  '#1a56db',
      })}
    >
      <MainTab.Screen
        name="Graphes"
        component={MyGraphsScreen}
        options={{ title: 'Mes Graphes' }}
      />
      <MainTab.Screen
        name="Collection"
        component={CollectionScreen}
        options={{ title: 'Collection' }}
      />
      <MainTab.Screen
        name="Historique"
        component={HistoryScreen}
        options={{ title: 'Historique' }}
      />
      <MainTab.Screen
        name="Paramètres"
        component={SettingsScreen}
        options={{ title: 'Paramètres' }}
      />
    </MainTab.Navigator>
  );
}

// ── Splash de chargement ──────────────────────────────────────────────────────
function LoadingScreen() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color="#1a56db" />
      <Text style={styles.loadingText}>Chargement…</Text>
    </View>
  );
}

// ── Navigateur racine ─────────────────────────────────────────────────────────
export default function AppNavigator() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading       = useAuthStore((s) => s.isLoading);

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <NavigationContainer>
      {isAuthenticated ? <MainTabNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0f4f8',
    gap: 16,
  },
  loadingText: {
    fontSize: 15,
    color: '#6b7280',
  },
});
