/**
 * navigation/AppNavigator.js
 * Navigateur racine de l'application.
 *
 * Structure :
 *   Si non authentifié → AuthStack
 *   Si authentifié     → MainTabs
 *     ├─ GraphesStack  → MyGraphsScreen → EditorScreen
 *     │                               → AnalyseScreen (Phase 4)
 *     │                               → PlusCourtCheminScreen (Phase 5)
 *     │                               → ColorationScreen (Phase 6)
 *     ├─ Collection
 *     ├─ Historique
 *     └─ Paramètres
 */

import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';

import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator }      from '@react-navigation/stack';
import { createBottomTabNavigator }  from '@react-navigation/bottom-tabs';

import useAuthStore from '../store/authStore';

import AuthScreen       from '../screens/AuthScreen';
import MyGraphsScreen   from '../screens/MyGraphsScreen';
import EditorScreen     from '../screens/EditorScreen';
import CollectionScreen from '../screens/CollectionScreen';
import HistoryScreen    from '../screens/HistoryScreen';
import SettingsScreen   from '../screens/SettingsScreen';

// Placeholders pour Phases 4, 5, 6
import AnalysePlaceholder       from '../screens/AnalyseScreen';
import ShortestPathPlaceholder  from '../screens/ShortestPathScreen';
import ColoringPlaceholder      from '../screens/ColoringScreen';

const AuthStack   = createStackNavigator();
const MainTab     = createBottomTabNavigator();
const GraphesStack = createStackNavigator();

// ── Pile Auth ─────────────────────────────────────────────────────────────────
function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Auth" component={AuthScreen} />
    </AuthStack.Navigator>
  );
}

// ── Pile Graphes (onglet principal) ───────────────────────────────────────────
const HEADER = {
  headerStyle:      { backgroundColor: '#fff', elevation: 0, shadowColor: 'transparent' },
  headerTitleStyle: { fontSize: 17, fontWeight: '700', color: '#111827' },
  headerTintColor:  '#1a56db',
};

function GraphesNavigator() {
  return (
    <GraphesStack.Navigator screenOptions={HEADER}>
      <GraphesStack.Screen
        name="MesGraphes"
        component={MyGraphsScreen}
        options={{ title: 'Mes Graphes' }}
      />
      <GraphesStack.Screen
        name="Éditeur"
        component={EditorScreen}
        options={{ title: 'Éditeur' }}
      />
      <GraphesStack.Screen
        name="Analyse"
        component={AnalysePlaceholder}
        options={{ title: 'Analyse' }}
      />
      <GraphesStack.Screen
        name="PlusCourtChemin"
        component={ShortestPathPlaceholder}
        options={{ title: 'Plus Court Chemin' }}
      />
      <GraphesStack.Screen
        name="Coloration"
        component={ColoringPlaceholder}
        options={{ title: 'Coloration' }}
      />
    </GraphesStack.Navigator>
  );
}

// ── Icônes ────────────────────────────────────────────────────────────────────
const TAB_ICONS = {
  Graphes:    '◈',
  Collection: '⊞',
  Historique: '⏱',
  Paramètres: '⚙',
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
        headerShown: false,
      })}
    >
      <MainTab.Screen name="Graphes"    component={GraphesNavigator} />
      <MainTab.Screen name="Collection" component={CollectionScreen}
        options={{ headerShown: true, title: 'Collection', ...HEADER }} />
      <MainTab.Screen name="Historique" component={HistoryScreen}
        options={{ headerShown: true, title: 'Historique', ...HEADER }} />
      <MainTab.Screen name="Paramètres" component={SettingsScreen}
        options={{ headerShown: true, title: 'Paramètres', ...HEADER }} />
    </MainTab.Navigator>
  );
}

// ── Splash ────────────────────────────────────────────────────────────────────
function LoadingScreen() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color="#1a56db" />
      <Text style={styles.loadingText}>Chargement…</Text>
    </View>
  );
}

// ── Racine ────────────────────────────────────────────────────────────────────
export default function AppNavigator() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading       = useAuthStore((s) => s.isLoading);

  if (isLoading) return <LoadingScreen />;

  return (
    <NavigationContainer>
      {isAuthenticated ? <MainTabNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loading:     { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f4f8', gap: 16 },
  loadingText: { fontSize: 15, color: '#6b7280' },
});
