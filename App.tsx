import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  ErrorBoundary,
  ErrorStateView,
  LoadingView,
  PreferencesProvider,
  usePreferences,
} from './src/components';
import { useAppInitialization } from './src/hooks';
import { RootNavigator } from './src/navigation';
import { getStatusBarStyleForScheme } from './src/utils';

function ThemedStatusBar() {
  const { resolvedScheme } = usePreferences();
  return <StatusBar style={getStatusBarStyleForScheme(resolvedScheme)} />;
}

function AppBootstrap() {
  const {
    status,
    error,
    health,
    languageService,
    courseService,
    lessonService,
    vocabularyService,
    learningProgressService,
    settingsService,
    retry,
  } = useAppInitialization();

  if (status === 'loading') {
    return <LoadingView message="Preparing local database..." />;
  }

  if (
    status === 'error' ||
    !languageService ||
    !courseService ||
    !lessonService ||
    !vocabularyService ||
    !learningProgressService ||
    !settingsService
  ) {
    return (
      <ErrorStateView
        title="Initialization Failed"
        message={error ?? 'Unable to initialize the application database.'}
        retryLabel="Retry"
        onRetry={retry}
      />
    );
  }

  return (
    <PreferencesProvider settingsService={settingsService}>
      <RootNavigator
        languageService={languageService}
        courseService={courseService}
        lessonService={lessonService}
        vocabularyService={vocabularyService}
        learningProgressService={learningProgressService}
        databaseHealth={health}
      />
      <ThemedStatusBar />
    </PreferencesProvider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <AppBootstrap />
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
