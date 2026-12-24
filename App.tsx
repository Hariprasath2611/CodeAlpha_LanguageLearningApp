import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ErrorBoundary } from './src/components';
import { RootNavigator } from './src/navigation';

export default function App() {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <RootNavigator />
        <StatusBar style="dark" />
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
