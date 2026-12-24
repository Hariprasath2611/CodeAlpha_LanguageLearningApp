import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  EmptyStateView,
  ErrorStateView,
  LoadingView,
  VocabularyCard,
  VocabularyFilterBar,
  usePreferences,
} from '../components';
import { MIN_TOUCH_TARGET, RADII, SPACING, TYPOGRAPHY } from '../constants';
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
  const { colors, scaleFont } = usePreferences();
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
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        {selectedLanguage ? (
          <Text
            style={[
              styles.eyebrow,
              { color: colors.primary, fontSize: scaleFont(TYPOGRAPHY.label.fontSize) },
            ]}
          >
            {selectedLanguage.flagEmoji} {selectedLanguage.name.toUpperCase()}
          </Text>
        ) : null}
        <Text
          style={[
            styles.title,
            { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.title.fontSize) },
          ]}
          accessibilityRole="header"
        >
          {title ?? 'Vocabulary'}
        </Text>
        {items.length > 0 ? (
          <Pressable
            style={[styles.practiceButton, { backgroundColor: colors.primary }]}
            onPress={onStartFlashcards}
            accessibilityRole="button"
            accessibilityLabel={`Practice flashcards with ${items.length} words`}
          >
            <Text
              style={[
                styles.practiceButtonText,
                {
                  color: colors.textOnPrimary,
                  fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize),
                },
              ]}
            >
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
        <View
          style={[styles.errorBanner, { backgroundColor: colors.errorLight }]}
          accessibilityRole="alert"
        >
          <Text
            style={[
              styles.errorText,
              { color: colors.error, fontSize: scaleFont(TYPOGRAPHY.caption.fontSize) },
            ]}
          >
            {error}
          </Text>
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
  },
  header: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.md,
  },
  eyebrow: {
    ...TYPOGRAPHY.label,
    letterSpacing: 0.8,
    marginBottom: SPACING.xs,
  },
  title: {
    ...TYPOGRAPHY.title,
    marginBottom: SPACING.md,
  },
  practiceButton: {
    minHeight: MIN_TOUCH_TARGET + 4,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  practiceButtonText: {
    ...TYPOGRAPHY.subtitle,
  },
  errorBanner: {
    marginHorizontal: SPACING.xl,
    marginBottom: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
  },
  errorText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xl,
  },
});
