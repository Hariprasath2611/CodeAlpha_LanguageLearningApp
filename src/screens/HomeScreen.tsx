import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { EmptyStateView, usePreferences } from '../components';
import { MIN_TOUCH_TARGET, RADII, SPACING, TYPOGRAPHY } from '../constants';
import type { DatabaseHealthReport } from '../database';
import type { Language } from '../models';
import type { CourseService, VocabularyService } from '../services';

interface HomeScreenProps {
  readonly selectedLanguage: Language | null;
  readonly courseService: CourseService;
  readonly vocabularyService: VocabularyService;
  readonly databaseHealth: DatabaseHealthReport | null;
  readonly addFocusListener?: (callback: () => void) => () => void;
  readonly onExploreCourses: () => void;
  readonly onBrowseVocabulary: () => void;
  readonly onChangeLanguage: () => void;
  readonly onOpenSettings: () => void;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function HomeScreen({
  selectedLanguage,
  courseService,
  vocabularyService,
  databaseHealth,
  addFocusListener,
  onExploreCourses,
  onBrowseVocabulary,
  onChangeLanguage,
  onOpenSettings,
}: HomeScreenProps) {
  const { colors, scaleFont, settings } = usePreferences();
  const [courseCount, setCourseCount] = useState<number | null>(null);
  const [vocabularyCount, setVocabularyCount] = useState<number | null>(null);
  const [focusVersion, setFocusVersion] = useState(0);

  useEffect(() => {
    if (!addFocusListener) {
      return undefined;
    }
    return addFocusListener(() => {
      setFocusVersion((prev) => prev + 1);
    });
  }, [addFocusListener]);

  useEffect(() => {
    if (!selectedLanguage) {
      return undefined;
    }

    let active = true;
    void focusVersion;
    Promise.all([
      courseService.listActiveCourses(selectedLanguage.id),
      vocabularyService.getVocabularyCount({ languageId: selectedLanguage.id }),
    ])
      .then(([courses, vocabCount]) => {
        if (active) {
          setCourseCount(courses.length);
          setVocabularyCount(vocabCount);
        }
      })
      .catch(() => {
        if (active) {
          setCourseCount(null);
          setVocabularyCount(null);
        }
      });

    return () => {
      active = false;
    };
  }, [courseService, focusVersion, selectedLanguage, vocabularyService]);

  if (!selectedLanguage) {
    return (
      <EmptyStateView
        title="No Language Selected"
        description="Choose a learning language to prepare your structured courses and lessons."
        actionLabel="Choose Language"
        onAction={onChangeLanguage}
      />
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View
        style={[
          styles.heroCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={styles.flag} accessible={false}>
          {selectedLanguage.flagEmoji}
        </Text>
        <Text
          style={[
            styles.eyebrow,
            { color: colors.primary, fontSize: scaleFont(TYPOGRAPHY.label.fontSize) },
          ]}
        >
          CURRENT LEARNING LANGUAGE
        </Text>
        <Text
          style={[
            styles.title,
            { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.title.fontSize) },
          ]}
          accessibilityRole="header"
        >
          {selectedLanguage.name}
        </Text>
        <Text
          style={[
            styles.nativeName,
            { color: colors.textSecondary, fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize) },
          ]}
        >
          {selectedLanguage.nativeName} · {selectedLanguage.code.toUpperCase()}
        </Text>
        <Text
          style={[
            styles.description,
            { color: colors.textMuted, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
          ]}
        >
          {selectedLanguage.description}
        </Text>

        <View style={styles.actions}>
          <Pressable
            style={[styles.primaryButton, { backgroundColor: colors.primary }]}
            onPress={onExploreCourses}
            accessibilityRole="button"
            accessibilityLabel={
              courseCount !== null
                ? `Explore ${courseCount} courses for ${selectedLanguage.name}`
                : `Explore courses for ${selectedLanguage.name}`
            }
          >
            <Text
              style={[
                styles.primaryButtonText,
                {
                  color: colors.textOnPrimary,
                  fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize),
                },
              ]}
            >
              {courseCount !== null
                ? `Explore Courses (${courseCount})`
                : 'Explore Courses'}
            </Text>
          </Pressable>

          <Pressable
            style={[styles.secondaryButton, { borderColor: colors.primary }]}
            onPress={onBrowseVocabulary}
            accessibilityRole="button"
            accessibilityLabel={
              vocabularyCount !== null
                ? `Browse ${vocabularyCount} vocabulary items`
                : 'Browse vocabulary'
            }
          >
            <Text
              style={[
                styles.secondaryButtonText,
                {
                  color: colors.primary,
                  fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize),
                },
              ]}
            >
              {vocabularyCount !== null
                ? `Browse Vocabulary (${vocabularyCount})`
                : 'Browse Vocabulary'}
            </Text>
          </Pressable>

          <View style={styles.inlineLinks}>
            <Pressable
              style={styles.tertiaryButton}
              onPress={onChangeLanguage}
              accessibilityRole="button"
              accessibilityLabel="Change learning language"
            >
              <Text
                style={[
                  styles.tertiaryButtonText,
                  {
                    color: colors.textSecondary,
                    fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
                  },
                ]}
              >
                Change Language
              </Text>
            </Pressable>
            <Pressable
              style={styles.tertiaryButton}
              onPress={onOpenSettings}
              accessibilityRole="button"
              accessibilityLabel="Open settings"
            >
              <Text
                style={[
                  styles.tertiaryButtonText,
                  {
                    color: colors.primary,
                    fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
                  },
                ]}
              >
                Settings
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      {settings ? (
        <View
          style={[
            styles.statusCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text
            style={[
              styles.cardTitle,
              {
                color: colors.textPrimary,
                fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize),
              },
            ]}
            accessibilityRole="header"
          >
            Your Learning Preferences
          </Text>
          <View style={styles.row}>
            <Text
              style={[
                styles.rowLabel,
                {
                  color: colors.textSecondary,
                  fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
                },
              ]}
            >
              Daily Goal
            </Text>
            <Text
              style={[
                styles.rowValue,
                {
                  color: colors.textPrimary,
                  fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
                },
              ]}
            >
              {settings.dailyGoalMinutes} min/day
            </Text>
          </View>
          <View style={styles.row}>
            <Text
              style={[
                styles.rowLabel,
                {
                  color: colors.textSecondary,
                  fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
                },
              ]}
            >
              Preferred Level
            </Text>
            <Text
              style={[
                styles.rowValue,
                {
                  color: colors.textPrimary,
                  fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
                },
              ]}
            >
              {capitalize(settings.preferredDifficulty)}
            </Text>
          </View>
          <View style={styles.row}>
            <Text
              style={[
                styles.rowLabel,
                {
                  color: colors.textSecondary,
                  fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
                },
              ]}
            >
              Theme
            </Text>
            <Text
              style={[
                styles.rowValue,
                {
                  color: colors.textPrimary,
                  fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
                },
              ]}
            >
              {capitalize(settings.themePreference)}
            </Text>
          </View>
        </View>
      ) : null}

      <View
        style={[
          styles.statusCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text
          style={[
            styles.cardTitle,
            {
              color: colors.textPrimary,
              fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize),
            },
          ]}
          accessibilityRole="header"
        >
          Foundation Status
        </Text>
        <View style={styles.row}>
          <Text
            style={[
              styles.rowLabel,
              {
                color: colors.textSecondary,
                fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
              },
            ]}
          >
            Database
          </Text>
          <Text
            style={[
              styles.rowValue,
              {
                color: colors.textPrimary,
                fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
              },
            ]}
          >
            {databaseHealth?.initialized ? 'Initialized & Verified' : 'Unavailable'}
          </Text>
        </View>
        <View style={styles.row}>
          <Text
            style={[
              styles.rowLabel,
              {
                color: colors.textSecondary,
                fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
              },
            ]}
          >
            Schema Version
          </Text>
          <Text
            style={[
              styles.rowValue,
              {
                color: colors.textPrimary,
                fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
              },
            ]}
          >
            v{databaseHealth?.schemaVersion ?? 0}
          </Text>
        </View>
        <View style={styles.row}>
          <Text
            style={[
              styles.rowLabel,
              {
                color: colors.textSecondary,
                fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
              },
            ]}
          >
            Foreign Keys
          </Text>
          <Text
            style={[
              styles.rowValue,
              {
                color: colors.textPrimary,
                fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
              },
            ]}
          >
            {databaseHealth?.foreignKeysEnabled ? 'Enabled' : 'Disabled'}
          </Text>
        </View>
        <View style={styles.row}>
          <Text
            style={[
              styles.rowLabel,
              {
                color: colors.textSecondary,
                fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
              },
            ]}
          >
            Tables Verified
          </Text>
          <Text
            style={[
              styles.rowValue,
              {
                color: colors.textPrimary,
                fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
              },
            ]}
          >
            {databaseHealth?.tables.length ?? 0}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: SPACING.xl,
  },
  heroCard: {
    borderRadius: RADII.lg,
    padding: SPACING.xl,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  flag: {
    fontSize: 48,
    marginBottom: SPACING.sm,
  },
  eyebrow: {
    ...TYPOGRAPHY.label,
    letterSpacing: 0.8,
    marginBottom: SPACING.xs,
  },
  title: {
    ...TYPOGRAPHY.title,
  },
  nativeName: {
    ...TYPOGRAPHY.subtitle,
    marginTop: 2,
  },
  description: {
    ...TYPOGRAPHY.body,
    textAlign: 'center',
    marginTop: SPACING.md,
    marginBottom: SPACING.lg,
  },
  actions: {
    width: '100%',
    gap: SPACING.sm,
  },
  primaryButton: {
    minHeight: MIN_TOUCH_TARGET + 4,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    ...TYPOGRAPHY.subtitle,
  },
  secondaryButton: {
    minHeight: MIN_TOUCH_TARGET + 4,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    ...TYPOGRAPHY.subtitle,
  },
  inlineLinks: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: SPACING.xs,
  },
  tertiaryButton: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tertiaryButtonText: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
  },
  statusCard: {
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    marginBottom: SPACING.lg,
  },
  cardTitle: {
    ...TYPOGRAPHY.subtitle,
    marginBottom: SPACING.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.xs,
    gap: SPACING.md,
  },
  rowLabel: {
    ...TYPOGRAPHY.body,
  },
  rowValue: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
});
