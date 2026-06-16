import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '@/auth/AuthContext';
import LoginScreen from '@/screens/LoginScreen';
import PlanningScreen from '@/screens/PlanningScreen';
import SenseisScreen from '@/screens/SenseisScreen';
import FichesScreen from '@/screens/FichesScreen';
import FicheDetailScreen from '@/screens/FicheDetailScreen';
import FicheEditScreen from '@/screens/FicheEditScreen';
import CompetitionsScreen from '@/screens/CompetitionsScreen';
import AnnouncementComposeScreen from '@/screens/AnnouncementComposeScreen';
import ProfileScreen from '@/screens/ProfileScreen';
import type { FichesStackParamList } from '@/navigation/types';
import { colors } from '@/theme/colors';

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: colors.red, background: colors.bg, card: colors.black, text: colors.white, border: colors.black },
};

const headerOptions = {
  headerStyle: { backgroundColor: colors.black },
  headerTintColor: colors.white,
  headerTitleStyle: { fontWeight: '800' as const },
};

// ===== Pile Effectifs (liste → détail) =====
const FichesStack = createNativeStackNavigator<FichesStackParamList>();
function FichesNavigator() {
  return (
    <FichesStack.Navigator screenOptions={headerOptions}>
      <FichesStack.Screen name="FichesList" component={FichesScreen} options={{ headerShown: false }} />
      <FichesStack.Screen name="FicheDetail" component={FicheDetailScreen} options={{ title: 'Fiche' }} />
      <FichesStack.Screen name="FicheEdit" component={FicheEditScreen} options={{ title: 'Modifier la fiche' }} />
    </FichesStack.Navigator>
  );
}

// ===== Onglets =====
const Tabs = createBottomTabNavigator();

function TabIcon({ icon, color }: { icon: string; color: string }) {
  return <Text style={{ fontSize: 20, color }}>{icon}</Text>;
}

function MainTabs() {
  const { user } = useAuth();
  const canFiches = !!user?.canViewFiches;
  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.red,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.border },
      }}
    >
      {canFiches && (
        <Tabs.Screen
          name="Planning"
          component={PlanningScreen}
          options={{ tabBarIcon: ({ color }) => <TabIcon icon="🗓️" color={color} /> }}
        />
      )}
      {canFiches && (
        <Tabs.Screen
          name="Sensei"
          component={SenseisScreen}
          options={{ tabBarIcon: ({ color }) => <TabIcon icon="🥋" color={color} /> }}
        />
      )}
      {canFiches && (
        <Tabs.Screen
          name="Effectifs"
          component={FichesNavigator}
          options={{ tabBarIcon: ({ color }) => <TabIcon icon="👥" color={color} /> }}
        />
      )}
      <Tabs.Screen
        name="Compétitions"
        component={CompetitionsScreen}
        options={{ tabBarIcon: ({ color }) => <TabIcon icon="🏆" color={color} /> }}
      />
      {canFiches && (
        <Tabs.Screen
          name="Annonces"
          component={AnnouncementComposeScreen}
          options={{ tabBarIcon: ({ color }) => <TabIcon icon="📣" color={color} /> }}
        />
      )}
      <Tabs.Screen
        name="Profil"
        component={ProfileScreen}
        options={{ tabBarIcon: ({ color }) => <TabIcon icon="👤" color={color} /> }}
      />
    </Tabs.Navigator>
  );
}

const RootStack = createNativeStackNavigator();

export default function RootNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.black }}>
        <ActivityIndicator size="large" color={colors.red} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navTheme}>
      <RootStack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <RootStack.Screen name="Main" component={MainTabs} />
        ) : (
          <RootStack.Screen name="Login" component={LoginScreen} />
        )}
      </RootStack.Navigator>
    </NavigationContainer>
  );
}
