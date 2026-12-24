import React from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  EmptyStateView,
  ErrorStateView,
  LanguageCard,
  LoadingView,
} from '../components';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../constants';
import type { Language } from '../models';

interface LanguageSelectionScreenProps {
  readonly languages: Language[];
  readonly selectedLanguage: Language | null;
  readonly isLoading: boolean;
  readonly isSaving: boolean;
  readonly error: string | null;
  readonly notice: string | null;
  readonly onSelectLanguage: (languageId: string) => Promise<Language | null>;
  readonly onRefresh: () => Promise<void>;
  readonly onContinue: () => void;
}

export function LanguageSelectionScreen({
  languages,
  selectedLanguage,
  isLoading,
  isSaving,
  error,
  notice,
  onSelectLanguage,
  onRefresh,
  onContinue,
}: LanguageSelectionScreenProps) {
  if (isLoading) {
    return <LoadingView message="Loading available languages..." />;
  }

  if (error && languages.length === 0) {
    return (
      <ErrorStateView
        title="Unable to Load Languages"
        message={error}
        retryLabel="Retry"
        onRetry={() => {
          void onRefresh();
        }}
      />
    );
  }

  if (languages.length === 0) {
    return (
      <EmptyStateView
        title="No Languages Available"
        description="No active learning languages were found in local storage."
        actionLabel="Refresh"
        onAction={() => {
          void onRefresh();
        }}
      />
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Choose a language to learn</Text>
        <Text style={styles.subtitle}>
          Your selection is saved locally and restored automatically when you reopen the app.
        </Text>
      </View>

      {notice ? (
        <View style={styles.noticeBanner} accessibilityRole="alert">
          <Text style={styles.noticeText}>{notice}</Text>
        </View>
      ) : null}

      {error ? (
        <View style={styles.errorBanner} accessibilityRole="alert">
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={languages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <LanguageCard
            language={item}
            isSelected={selectedLanguage?.id === item.id}
            disabled={isSaving}
            onPress={(language) => {
              void onSelectLanguage(language.id);
            }}
          />
        )}
      />

      <View style={styles.footer}>
        <Pressable
          style={[
            styles.continueButton,
            (!selectedLanguage || isSaving) && styles.continueButtonDisabled,
          ]}
          disabled={!selectedLanguage || isSaving}
          onPress={onContinue}
          accessibilityRole="button"
        >
          <Text style={styles.continueButtonText}>
            {selectedLanguage
              ? `Continue with ${selectedLanguage.name}`
              : 'Select a Language'}
          </Text>
        </Pressable>
      </View>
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
  title: {
    ...TYPOGRAPHY.title,
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  noticeBanner: {
    marginHorizontal: SPACING.xl,
    marginBottom: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: COLORS.warningLight,
  },
  noticeText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.warning,
    fontWeight: '600',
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
  footer: {
    padding: SPACING.xl,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  continueButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.lg,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  continueButtonDisabled: {
    backgroundColor: COLORS.border,
  },
  continueButtonText: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textOnPrimary,
  },
});
