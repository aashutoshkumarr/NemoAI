import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as ExpoSplashScreen from 'expo-splash-screen';
import ErrorBoundary from './src/components/ErrorBoundary';
import { AppProvider, useApp } from './src/context/AppContext';
import AppNavigator from './src/navigation/AppNavigator';

ExpoSplashScreen.preventAutoHideAsync().catch(() => {});

function RootShell() {
  const { hydrated } = useApp();

  useEffect(() => {
    if (hydrated) {
      ExpoSplashScreen.hideAsync().catch(() => {});
    }
  }, [hydrated]);

  return <AppNavigator />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <AppProvider>
          <RootShell />
        </AppProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
