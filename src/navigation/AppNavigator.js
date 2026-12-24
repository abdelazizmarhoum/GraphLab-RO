/**
 * navigation/AppNavigator.js
 * Navigateur racine de l'application — Modern Precision Lab themed.
 */

import React, { useMemo } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
} from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import useAuthStore from '../store/authStore';
import useTheme from '../theme/useTheme';

import AuthScreen         from '../screens/AuthScreen';
import MyGraphsScreen     from '../screens/MyGraphsScreen';
import EditorScreen       from '../screens/EditorScreen';
import CollectionScreen   from '../screens/CollectionScreen';
import HistoryScreen      from '../screens/HistoryScreen';
import SettingsScreen     from '../screens/SettingsScreen';
import AnalyseScreen      from '../screens/AnalyseScreen';
import ShortestPathScreen from '../screens/ShortestPathScreen';
import ColoringScreen     from '../screens/ColoringScreen';

const AuthStack    = createStackNavigator();
const MainTab      = createBottomTabNavigator();
const GraphesStack = createStackNavigator();

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Auth" component={AuthScreen} />
    </AuthStack.Navigator>
  );
}

function useHeaderOptions() {
  const { colors } = useTheme();
  return useMemo(() => ({
    headerStyle: {
      backgroundColor: colors.surface,
      elevation: 0,
      shadowOpacity: 0,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    headerTitleStyle: {
      fontSize: 17,
      fontWeight: '700',
      color: colors.text,
      letterSpacing: -0.2,
    },
    headerTintColor: colors.primary,
    headerBackTitleVisible: false,
  }), [colors]);
}

function GraphesNavigator() {
  const headerOptions = useHeaderOptions();
  return (
    <GraphesStack.Navigator screenOptions={headerOptions}>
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
        component={AnalyseScreen}
        options={{ title: 'Analyse' }}
      />
      <GraphesStack.Screen
        name="PlusCourtChemin"
        component={ShortestPathScreen}
        options={{ title: 'Plus Court Chemin' }}
      />
      <GraphesStack.Screen
        name="Coloration"
        component={ColoringScreen}
        options={{ title: 'Coloration' }}
      />
    </GraphesStack.Navigator>
  );
}

const TAB_ICONS = {
  Graphes:    { active: 'git-network', inactive: 'git-network-outline' },
  Collection: { active: 'albums',      inactive: 'albums-outline' },
  Historique: { active: 'time',        inactive: 'time-outline' },
  Paramètres: { active: 'settings',    inactive: 'settings-outline' },
};

function MainTabNavigator() {
  const { colors } = useTheme();
  const headerOptions = useHeaderOptions();

  return (
    <MainTab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color }) => {
          const iconSet = TAB_ICONS[route.name] || { active: 'ellipse', inactive: 'ellipse-outline' };
          return (
            <View
              style={[
                styles.tabIconWrap,
                focused && { backgroundColor: colors.primarySoft },
              ]}
            >
              <Ionicons
                name={focused ? iconSet.active : iconSet.inactive}
                size={20}
                color={color}
              />
            </View>
          );
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.tabBarBg,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 64,
          paddingTop: 6,
          paddingBottom: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
        },
        headerShown: false,
      })}
    >
      <MainTab.Screen name="Graphes" component={GraphesNavigator} />
      <MainTab.Screen
        name="Collection"
        component={CollectionScreen}
        options={{ headerShown: true, title: 'Collection', ...headerOptions }}
      />
      <MainTab.Screen
        name="Historique"
        component={HistoryScreen}
        options={{ headerShown: true, title: 'Historique', ...headerOptions }}
      />
      <MainTab.Screen
        name="Paramètres"
        component={SettingsScreen}
        options={{ headerShown: true, title: 'Paramètres', ...headerOptions }}
      />
    </MainTab.Navigator>
  );
}

function LoadingScreen() {
  const { colors } = useTheme();
  return (
    <View style={[styles.loading, { backgroundColor: colors.bg }]}>
      <View
        style={[
          styles.loadingBadge,
          { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
        ]}
      >
        <Ionicons name="git-network" size={30} color={colors.primary} />
      </View>
      <ActivityIndicator size="small" color={colors.primary} />
      <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
        Initialisation de GraphLab RO…
      </Text>
    </View>
  );
}

export default function AppNavigator() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading       = useAuthStore((s) => s.isLoading);
  const { isDark, colors } = useTheme();

  const navTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.primary,
        background: colors.bg,
        card: colors.surface,
        text: colors.text,
        border: colors.border,
        notification: colors.accent,
      },
    };
  }, [isDark, colors]);

  if (isLoading) return <LoadingScreen />;

  return (
    <NavigationContainer theme={navTheme}>
      {isAuthenticated ? <MainTabNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabIconWrap: {
    width: 44,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
  },
  loadingBadge: {
    width: 64,
    height: 64,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '500',
  },
});
