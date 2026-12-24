import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ErrorBoundary, ErrorStateView, LoadingView } from './src/components';
import { useAppInitialization } from './src/hooks';
import { RootNavigator } from './src/navigation';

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
    !learningProgressService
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
    <RootNavigator
      languageService={languageService}
      courseService={courseService}
      lessonService={lessonService}
      vocabularyService={vocabularyService}
      learningProgressService={learningProgressService}
      databaseHealth={health}
    />
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <AppBootstrap />
        <StatusBar style="dark" />
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
