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
  usePreferences,
} from '../components';
import { MIN_TOUCH_TARGET, RADII, SPACING, TYPOGRAPHY } from '../constants';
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
  const { colors, scaleFont } = usePreferences();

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

  const canContinue = Boolean(selectedLanguage) && !isSaving;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text
          style={[
            styles.title,
            { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.title.fontSize) },
          ]}
          accessibilityRole="header"
        >
          Choose a language to learn
        </Text>
        <Text
          style={[
            styles.subtitle,
            { color: colors.textSecondary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
          ]}
        >
          Your selection is saved locally and restored automatically when you reopen the app.
        </Text>
      </View>

      {notice ? (
        <View
          style={[styles.banner, { backgroundColor: colors.warningLight }]}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <Text
            style={[
              styles.bannerText,
              { color: colors.warning, fontSize: scaleFont(TYPOGRAPHY.caption.fontSize) },
            ]}
          >
            {notice}
          </Text>
        </View>
      ) : null}

      {error ? (
        <View
          style={[styles.banner, { backgroundColor: colors.errorLight }]}
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
        >
          <Text
            style={[
              styles.bannerText,
              { color: colors.error, fontSize: scaleFont(TYPOGRAPHY.caption.fontSize) },
            ]}
          >
            {error}
          </Text>
        </View>
      ) : null}

      <FlatList
        data={languages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        accessibilityRole="radiogroup"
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

      <View
        style={[
          styles.footer,
          { borderTopColor: colors.border, backgroundColor: colors.surface },
        ]}
      >
        <Pressable
          style={[
            styles.continueButton,
            { backgroundColor: canContinue ? colors.primary : colors.border },
          ]}
          disabled={!canContinue}
          onPress={onContinue}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canContinue }}
          accessibilityLabel={
            selectedLanguage
              ? `Continue with ${selectedLanguage.name}`
              : 'Select a language to continue'
          }
        >
          <Text
            style={[
              styles.continueButtonText,
              {
                color: canContinue ? colors.textOnPrimary : colors.textMuted,
                fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize),
              },
            ]}
          >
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
  },
  header: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.md,
  },
  title: {
    ...TYPOGRAPHY.title,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    ...TYPOGRAPHY.body,
  },
  banner: {
    marginHorizontal: SPACING.xl,
    marginBottom: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
  },
  bannerText: {
    ...TYPOGRAPHY.caption,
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
  },
  continueButton: {
    minHeight: MIN_TOUCH_TARGET + 8,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueButtonText: {
    ...TYPOGRAPHY.subtitle,
  },
});
