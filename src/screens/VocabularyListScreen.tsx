import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  EmptyStateView,
  ErrorStateView,
  LoadingView,
  VocabularyCard,
  VocabularyFilterBar,
} from '../components';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../constants';
import { useVocabulary } from '../hooks';
import type { Language } from '../models';
import type { VocabularyService } from '../services';

interface VocabularyListScreenProps {
  readonly vocabularyService: VocabularyService;
  readonly selectedLanguage: Language | null;
  readonly lessonId?: string;
  readonly title?: string;
  readonly onStartFlashcards: () => void;
  readonly onChooseLanguage: () => void;
}

export function VocabularyListScreen({
  vocabularyService,
  selectedLanguage,
  lessonId,
  title,
  onStartFlashcards,
  onChooseLanguage,
}: VocabularyListScreenProps) {
  const {
    items,
    isLoading,
    hasLoaded,
    error,
    searchQuery,
    selectedPartOfSpeech,
    hasActiveFilters,
    setSearchQuery,
    setSelectedPartOfSpeech,
    clearFilters,
    refresh,
  } = useVocabulary(vocabularyService, {
    languageId: selectedLanguage?.id ?? null,
    lessonId,
  });

  if (!lessonId && !selectedLanguage) {
    return (
      <EmptyStateView
        title="No Language Selected"
        description="Choose a learning language first to explore its vocabulary."
        actionLabel="Select Language"
        onAction={onChooseLanguage}
      />
    );
  }

  if (!hasLoaded && isLoading) {
    return <LoadingView message="Loading vocabulary..." />;
  }

  if (error && items.length === 0 && !hasActiveFilters) {
    return (
      <ErrorStateView
        title="Unable to Load Vocabulary"
        message={error}
        retryLabel="Retry"
        onRetry={() => {
          void refresh();
        }}
      />
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {selectedLanguage ? (
          <Text style={styles.eyebrow}>
            {selectedLanguage.flagEmoji} {selectedLanguage.name.toUpperCase()}
          </Text>
        ) : null}
        <Text style={styles.title}>{title ?? 'Vocabulary'}</Text>
        {items.length > 0 ? (
          <Pressable
            style={styles.practiceButton}
            onPress={onStartFlashcards}
            accessibilityRole="button"
          >
            <Text style={styles.practiceButtonText}>
              Practice Flashcards ({items.length})
            </Text>
          </Pressable>
        ) : null}
      </View>

      <VocabularyFilterBar
        searchQuery={searchQuery}
        selectedPartOfSpeech={selectedPartOfSpeech}
        resultCount={items.length}
        hasActiveFilters={hasActiveFilters}
        onSearchChange={setSearchQuery}
        onPartOfSpeechChange={setSelectedPartOfSpeech}
        onClearFilters={clearFilters}
      />

      {error ? (
        <View style={styles.errorBanner} accessibilityRole="alert">
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {items.length === 0 ? (
        hasActiveFilters ? (
          <EmptyStateView
            title="No Matching Words"
            description="Try a different search term or part-of-speech filter."
            actionLabel="Clear Filters"
            onAction={clearFilters}
          />
        ) : (
          <EmptyStateView
            title="No Vocabulary Yet"
            description="Vocabulary items for this view will appear here once added."
            actionLabel="Refresh"
            onAction={() => {
              void refresh();
            }}
          />
        )
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          refreshing={isLoading}
          onRefresh={() => {
            void refresh();
          }}
          renderItem={({ item }) => <VocabularyCard item={item} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.md,
  },
  eyebrow: {
    ...TYPOGRAPHY.label,
    color: COLORS.primary,
    letterSpacing: 0.8,
    marginBottom: SPACING.xs,
  },
  title: {
    ...TYPOGRAPHY.title,
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  practiceButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  practiceButtonText: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textOnPrimary,
  },
  errorBanner: {
    marginHorizontal: SPACING.xl,
    marginBottom: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: COLORS.errorLight,
  },
  errorText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.error,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xl,
  },
});
