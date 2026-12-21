import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import SplashScreen from '../screens/SplashScreen';
import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import DashboardScreen from '../screens/DashboardScreen';
import TransactionsScreen from '../screens/TransactionsScreen';
import ChatScreen from '../screens/ChatScreen';
import BudgetScreen from '../screens/BudgetScreen';
import GoalsScreen from '../screens/GoalsScreen';
import StatementScreen from '../screens/StatementScreen';
import SettingsScreen from '../screens/SettingsScreen';
import { useApp } from '../context/AppContext';
import { subscribeNotificationTaps } from '../services/notificationService';
import { COLORS, SHADOWS } from '../theme';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const navigationRef = createNavigationContainerRef();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.navy,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
        tabBarIcon: ({ focused, color, size }) => {
          if (route.name === 'Chat') {
            return (
              <View style={[styles.aiTabCircle, focused && styles.aiTabFocused]}>
                <Ionicons name="mic" size={22} color={COLORS.white} />
              </View>
            );
          }
          const icons = {
            Dashboard: focused ? 'home' : 'home-outline',
            Transactions: focused ? 'receipt' : 'receipt-outline',
            Budgets: focused ? 'layers' : 'layers-outline',
            Settings: focused ? 'person-circle' : 'person-circle-outline',
          };
          return <Ionicons name={icons[route.name] || 'ellipse'} size={size - 1} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'Home' }} />
      <Tab.Screen name="Transactions" component={TransactionsScreen} options={{ title: 'Activity' }} />
      <Tab.Screen name="Chat" component={ChatScreen} options={{ title: 'Nemo' }} />
      <Tab.Screen name="Budgets" component={BudgetScreen} options={{ title: 'Plans' }} />
      <Tab.Screen name="Settings" component={SettingsScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { hydrated, session, profile } = useApp();

  useEffect(() => {
    const unsub = subscribeNotificationTaps((targetScreen) => {
      if (!navigationRef.isReady() || !session || !profile?.onboardingCompleted) return;
      if (targetScreen === 'Goals' || targetScreen === 'Statement') {
        navigationRef.navigate(targetScreen);
      } else if (['Dashboard', 'Transactions', 'Chat', 'Budgets', 'Settings'].includes(targetScreen)) {
        navigationRef.navigate('MainTabs', { screen: targetScreen });
      }
    });
    return unsub;
  }, [session, profile?.onboardingCompleted]);

  if (!hydrated) return null;

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        {!session ? (
          <>
            <Stack.Screen name="Splash" component={SplashScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Signup" component={SignupScreen} />
          </>
        ) : !profile.onboardingCompleted ? (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        ) : (
          <>
            <Stack.Screen name="MainTabs" component={MainTabs} />
            <Stack.Screen name="Goals" component={GoalsScreen} />
            <Stack.Screen name="Statement" component={StatementScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    height: 68,
    paddingBottom: 10,
    paddingTop: 6,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    ...SHADOWS.md,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  aiTabCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 3,
    borderColor: COLORS.white,
    ...SHADOWS.md,
  },
  aiTabFocused: {
    backgroundColor: COLORS.teal,
  },
});
