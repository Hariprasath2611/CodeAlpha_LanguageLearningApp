import React from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  ErrorStateView,
  LoadingView,
  SettingsChoiceRow,
  SettingsInfoRow,
  SettingsSection,
  SettingsToggleRow,
  usePreferences,
  type SettingsChoiceOption,
} from '../components';
import { MIN_TOUCH_TARGET, RADII, SPACING, TYPOGRAPHY } from '../constants';
import type {
  DifficultyLevel,
  Language,
  TextScalePreference,
  ThemePreference,
} from '../models';

interface SettingsScreenProps {
  readonly selectedLanguage: Language | null;
  readonly onChangeLanguage: () => void;
}

const APP_NAME = 'Language Learning App';
const APP_VERSION = '1.0.0';

const DIFFICULTY_OPTIONS: readonly SettingsChoiceOption<DifficultyLevel>[] = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

const DAILY_GOAL_OPTIONS: readonly SettingsChoiceOption<number>[] = [
  { value: 5, label: '5 min' },
  { value: 10, label: '10 min' },
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 45, label: '45 min' },
  { value: 60, label: '60 min' },
];

const THEME_OPTIONS: readonly SettingsChoiceOption<ThemePreference>[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const TEXT_SCALE_OPTIONS: readonly SettingsChoiceOption<TextScalePreference>[] = [
  { value: 'small', label: 'Small' },
  { value: 'normal', label: 'Normal' },
  { value: 'large', label: 'Large' },
];

export function SettingsScreen({
  selectedLanguage,
  onChangeLanguage,
}: SettingsScreenProps) {
  const {
    settings,
    colors,
    resolvedScheme,
    reduceMotionEnabled,
    scaleFont,
    isLoading,
    hasLoaded,
    isSaving,
    error,
    feedback,
    updateSettings,
    resetPreferences,
    clearFeedback,
    refresh,
  } = usePreferences();

  if (!hasLoaded && isLoading) {
    return <LoadingView message="Loading your preferences..." />;
  }

  if (error && !settings) {
    return (
      <ErrorStateView
        title="Unable to Load Settings"
        message={error}
        retryLabel="Retry"
        onRetry={() => {
          void refresh();
        }}
      />
    );
  }

  if (!settings) {
    return <LoadingView message="Preparing settings..." />;
  }

  const handleConfirmReset = () => {
    const message =
      'Restore theme, text size, difficulty, daily goal, reminders, notifications, and sound preferences to their defaults? Your selected language and learning progress will be kept.';

    if (Platform.OS === 'web') {
      const maybeConfirm = (globalThis as { confirm?: (msg: string) => boolean }).confirm;
      if (typeof maybeConfirm === 'function' && maybeConfirm(message)) {
        void resetPreferences({ preserveSelectedLanguage: true });
      }
      return;
    }

    Alert.alert('Reset Preferences', message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: () => {
          void resetPreferences({ preserveSelectedLanguage: true });
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      {feedback ? (
        <Pressable
          style={[styles.feedbackBanner, { backgroundColor: colors.successLight }]}
          onPress={clearFeedback}
          accessibilityRole="button"
          accessibilityLabel={`${feedback} Tap to dismiss.`}
          accessibilityLiveRegion="polite"
        >
          <Text
            style={[
              styles.feedbackText,
              { color: colors.success, fontSize: scaleFont(TYPOGRAPHY.caption.fontSize) },
            ]}
          >
            {feedback}
          </Text>
        </Pressable>
      ) : null}

      {error ? (
        <View
          style={[styles.errorBanner, { backgroundColor: colors.errorLight }]}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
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

      <SettingsSection
        title="Learning Preferences"
        description="Saved locally in SQLite and restored on every launch."
      >
        <SettingsInfoRow
          label="Learning Language"
          value={
            selectedLanguage
              ? `${selectedLanguage.flagEmoji} ${selectedLanguage.name} ›`
              : 'Choose ›'
          }
          onPress={onChangeLanguage}
          accessibilityHint="Opens the language selection screen"
        />
        <SettingsChoiceRow
          label="Preferred Difficulty"
          description="Used as your target learning pace."
          options={DIFFICULTY_OPTIONS}
          selectedValue={
            settings.preferredDifficulty === 'elementary'
              ? 'beginner'
              : settings.preferredDifficulty
          }
          disabled={isSaving}
          showDivider
          onSelect={(preferredDifficulty) => {
            void updateSettings(
              { preferredDifficulty },
              `Preferred difficulty set to ${preferredDifficulty}.`,
            );
          }}
        />
        <SettingsChoiceRow
          label="Daily Learning Goal"
          description="Target minutes to study each day."
          options={DAILY_GOAL_OPTIONS}
          selectedValue={settings.dailyGoalMinutes}
          disabled={isSaving}
          showDivider
          onSelect={(dailyGoalMinutes) => {
            void updateSettings(
              { dailyGoalMinutes },
              `Daily goal updated to ${dailyGoalMinutes} minutes.`,
            );
          }}
        />
        <SettingsToggleRow
          label="Daily Learning Reminders"
          description="Preference stored for future reminder scheduling."
          value={settings.reminderEnabled}
          disabled={isSaving}
          showDivider
          onValueChange={(reminderEnabled) => {
            void updateSettings(
              { reminderEnabled },
              reminderEnabled ? 'Learning reminders enabled.' : 'Learning reminders disabled.',
            );
          }}
        />
      </SettingsSection>

      <SettingsSection
        title="Application Preferences"
        description={`Active appearance: ${resolvedScheme === 'dark' ? 'Dark' : 'Light'} mode.`}
      >
        <SettingsChoiceRow
          label="Theme"
          description="Choose Light, Dark, or follow your device setting."
          options={THEME_OPTIONS}
          selectedValue={settings.themePreference}
          disabled={isSaving}
          onSelect={(themePreference) => {
            void updateSettings(
              { themePreference },
              `Theme switched to ${themePreference}.`,
            );
          }}
        />
        <SettingsToggleRow
          label="Notifications"
          description="Allow app notification preferences."
          value={settings.notificationsEnabled}
          disabled={isSaving}
          showDivider
          onValueChange={(notificationsEnabled) => {
            void updateSettings(
              { notificationsEnabled },
              notificationsEnabled ? 'Notifications enabled.' : 'Notifications disabled.',
            );
          }}
        />
        <SettingsToggleRow
          label="Sound Effects"
          description="Preference for feedback sounds in practice sessions."
          value={settings.soundEffectsEnabled}
          disabled={isSaving}
          showDivider
          onValueChange={(soundEffectsEnabled) => {
            void updateSettings(
              { soundEffectsEnabled },
              soundEffectsEnabled ? 'Sound effects enabled.' : 'Sound effects disabled.',
            );
          }}
        />
      </SettingsSection>

      <SettingsSection
        title="Accessibility"
        description="System font scaling and screen reader labels remain supported alongside app text size."
      >
        <SettingsChoiceRow
          label="Text Size"
          description="Adjusts typography scale inside supported screens."
          options={TEXT_SCALE_OPTIONS}
          selectedValue={settings.textScalePreference}
          disabled={isSaving}
          onSelect={(textScalePreference) => {
            void updateSettings(
              { textScalePreference },
              `Text size set to ${textScalePreference}.`,
            );
          }}
        />
        <View
          style={[
            styles.previewBox,
            { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
          ]}
        >
          <Text
            style={{
              color: colors.textPrimary,
              fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
              lineHeight: scaleFont(TYPOGRAPHY.body.lineHeight),
            }}
          >
            Preview: Hola — Hello. Consistent reading comfort makes daily practice easier.
          </Text>
        </View>
        <SettingsInfoRow
          label="System Reduced Motion"
          value={reduceMotionEnabled ? 'Enabled (animations reduced)' : 'Off'}
          showDivider
        />
      </SettingsSection>

      <SettingsSection title="Application Information">
        <SettingsInfoRow label="App Name" value={APP_NAME} />
        <SettingsInfoRow label="Version" value={APP_VERSION} showDivider />
        <SettingsInfoRow label="Storage" value="Local SQLite (offline-first)" showDivider />
        <View
          style={[
            styles.infoBlock,
            { borderTopWidth: 1, borderTopColor: colors.border },
          ]}
        >
          <Text
            style={[
              styles.infoHeading,
              { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.caption.fontSize) },
            ]}
          >
            About
          </Text>
          <Text
            style={[
              styles.infoParagraph,
              { color: colors.textSecondary, fontSize: scaleFont(TYPOGRAPHY.caption.fontSize) },
            ]}
          >
            Project 4 of the CodeAlpha App Development Internship. Learn structured
            languages through courses, lessons, vocabulary, flashcards, and local progress
            tracking.
          </Text>
        </View>
        <View
          style={[
            styles.infoBlock,
            { borderTopWidth: 1, borderTopColor: colors.border },
          ]}
        >
          <Text
            style={[
              styles.infoHeading,
              { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.caption.fontSize) },
            ]}
          >
            Privacy Notice (Placeholder)
          </Text>
          <Text
            style={[
              styles.infoParagraph,
              { color: colors.textSecondary, fontSize: scaleFont(TYPOGRAPHY.caption.fontSize) },
            ]}
          >
            All learning preferences, courses, lessons, vocabulary, and progress are stored
            locally on your device in SQLite. No cloud account or formal external privacy
            policy is configured in this build.
          </Text>
        </View>
        <View
          style={[
            styles.infoBlock,
            { borderTopWidth: 1, borderTopColor: colors.border },
          ]}
        >
          <Text
            style={[
              styles.infoHeading,
              { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.caption.fontSize) },
            ]}
          >
            Credits
          </Text>
          <Text
            style={[
              styles.infoParagraph,
              { color: colors.textSecondary, fontSize: scaleFont(TYPOGRAPHY.caption.fontSize) },
            ]}
          >
            Built with React Native, Expo, TypeScript, React Navigation, and Expo SQLite.
          </Text>
        </View>
      </SettingsSection>

      <Pressable
        style={[
          styles.resetButton,
          { borderColor: colors.error, backgroundColor: colors.errorLight },
        ]}
        disabled={isSaving}
        onPress={handleConfirmReset}
        accessibilityRole="button"
        accessibilityLabel="Reset preferences to defaults"
        accessibilityHint="Opens a confirmation dialog before restoring default settings"
      >
        <Text
          style={[
            styles.resetButtonText,
            { color: colors.error, fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize) },
          ]}
        >
          Reset Preferences to Defaults
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: SPACING.xl,
    paddingBottom: SPACING.xxl,
  },
  feedbackBanner: {
    padding: SPACING.md,
    borderRadius: RADII.md,
    marginBottom: SPACING.md,
  },
  feedbackText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
  errorBanner: {
    padding: SPACING.md,
    borderRadius: RADII.md,
    marginBottom: SPACING.md,
  },
  errorText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
  previewBox: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
  },
  infoBlock: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  infoHeading: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    marginBottom: SPACING.xs,
  },
  infoParagraph: {
    ...TYPOGRAPHY.caption,
    lineHeight: 20,
  },
  resetButton: {
    minHeight: MIN_TOUCH_TARGET + 8,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetButtonText: {
    ...TYPOGRAPHY.subtitle,
  },
});
