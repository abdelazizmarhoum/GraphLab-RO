/**
 * navigation/AppNavigator.js
 * Navigateur racine de l'application (100% local, sans authentification).
 *
 * Structure :
 *   MainTabs
 *     ├─ GraphesStack → MesGraphes → Éditeur → Analyse | PlusCourtChemin | Coloration
 *     └─ Paramètres
 */

import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
} from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import useTheme from '../theme/useTheme';

import MyGraphsScreen      from '../screens/MyGraphsScreen';
import EditorScreen        from '../screens/EditorScreen';
import ScanGraphScreen     from '../screens/ScanGraphScreen';
import PdfReportsScreen    from '../screens/PdfReportsScreen';
import SettingsScreen      from '../screens/SettingsScreen';
import AnalyseScreen       from '../screens/AnalyseScreen';
import ShortestPathScreen  from '../screens/ShortestPathScreen';
import KruskalScreen       from '../screens/KruskalScreen';
import FordFulkersonScreen from '../screens/FordFulkersonScreen';
import ColoringScreen      from '../screens/ColoringScreen';

const MainTab      = createBottomTabNavigator();
const GraphesStack = createStackNavigator();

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
        name="ScanGraph"
        component={ScanGraphScreen}
        options={{ title: 'Scanner un graphe' }}
      />
      <GraphesStack.Screen
        name="PdfReports"
        component={PdfReportsScreen}
        options={{ title: 'Rapports PDF' }}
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
        name="Kruskal"
        component={KruskalScreen}
        options={{ title: 'Arbre Couvrant (ACM)' }}
      />
      <GraphesStack.Screen
        name="FordFulkerson"
        component={FordFulkersonScreen}
        options={{ title: 'Flot Maximal' }}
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
  Paramètres: { active: 'settings',    inactive: 'settings-outline' },
};

function MainTabNavigator() {
  const { colors } = useTheme();
  const headerOptions = useHeaderOptions();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 10);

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
          height: 58 + bottomInset,
          paddingTop: 6,
          paddingBottom: bottomInset,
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
        name="Paramètres"
        component={SettingsScreen}
        options={{ headerShown: true, title: 'Paramètres', ...headerOptions }}
      />
    </MainTab.Navigator>
  );
}

export default function AppNavigator() {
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

  return (
    <NavigationContainer theme={navTheme}>
      <MainTabNavigator />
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
});
