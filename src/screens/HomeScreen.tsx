import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { EmptyStateView } from '../components';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../constants';
import type { DatabaseHealthReport } from '../database';
import type { Language } from '../models';
import type { CourseService, VocabularyService } from '../services';

interface HomeScreenProps {
  readonly selectedLanguage: Language | null;
  readonly courseService: CourseService;
  readonly vocabularyService: VocabularyService;
  readonly databaseHealth: DatabaseHealthReport | null;
  readonly onExploreCourses: () => void;
  readonly onBrowseVocabulary: () => void;
  readonly onChangeLanguage: () => void;
}

export function HomeScreen({
  selectedLanguage,
  courseService,
  vocabularyService,
  databaseHealth,
  onExploreCourses,
  onBrowseVocabulary,
  onChangeLanguage,
}: HomeScreenProps) {
  const [courseCount, setCourseCount] = useState<number | null>(null);
  const [vocabularyCount, setVocabularyCount] = useState<number | null>(null);

  useEffect(() => {
    if (!selectedLanguage) {
      return;
    }

    let active = true;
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
  }, [courseService, selectedLanguage, vocabularyService]);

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
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.heroCard}>
        <Text style={styles.flag}>{selectedLanguage.flagEmoji}</Text>
        <Text style={styles.eyebrow}>CURRENT LEARNING LANGUAGE</Text>
        <Text style={styles.title}>{selectedLanguage.name}</Text>
        <Text style={styles.nativeName}>
          {selectedLanguage.nativeName} · {selectedLanguage.code.toUpperCase()}
        </Text>
        <Text style={styles.description}>{selectedLanguage.description}</Text>

        <View style={styles.actions}>
          <Pressable
            style={styles.primaryButton}
            onPress={onExploreCourses}
            accessibilityRole="button"
          >
            <Text style={styles.primaryButtonText}>
              {courseCount !== null
                ? `Explore Courses (${courseCount})`
                : 'Explore Courses'}
            </Text>
          </Pressable>

          <Pressable
            style={styles.secondaryButton}
            onPress={onBrowseVocabulary}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryButtonText}>
              {vocabularyCount !== null
                ? `Browse Vocabulary (${vocabularyCount})`
                : 'Browse Vocabulary'}
            </Text>
          </Pressable>

          <Pressable
            style={styles.tertiaryButton}
            onPress={onChangeLanguage}
            accessibilityRole="button"
          >
            <Text style={styles.tertiaryButtonText}>Change Language</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.statusCard}>
        <Text style={styles.cardTitle}>Foundation Status</Text>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Database</Text>
          <Text style={styles.rowValue}>
            {databaseHealth?.initialized ? 'Initialized & Verified' : 'Unavailable'}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Schema Version</Text>
          <Text style={styles.rowValue}>
            v{databaseHealth?.schemaVersion ?? 0}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Foreign Keys</Text>
          <Text style={styles.rowValue}>
            {databaseHealth?.foreignKeysEnabled ? 'Enabled' : 'Disabled'}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Tables Verified</Text>
          <Text style={styles.rowValue}>
            {databaseHealth?.tables.length ?? 0}
          </Text>
        </View>
      </View>

      <View style={styles.statusCard}>
        <Text style={styles.cardTitle}>Upcoming Modules</Text>
        <Text style={styles.placeholderText}>
          Lessons, vocabulary drills, quizzes, and learning progress tracking
          will build directly on top of your selected courses.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SPACING.xl,
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  flag: {
    fontSize: 48,
    marginBottom: SPACING.sm,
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
  },
  nativeName: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  description: {
    ...TYPOGRAPHY.body,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: SPACING.md,
    marginBottom: SPACING.lg,
  },
  actions: {
    width: '100%',
    gap: SPACING.sm,
  },
  primaryButton: {
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
  },
  primaryButtonText: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textOnPrimary,
  },
  secondaryButton: {
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    alignItems: 'center',
  },
  secondaryButtonText: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.primary,
  },
  tertiaryButton: {
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
  },
  tertiaryButtonText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  statusCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
  },
  cardTitle: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.xs,
  },
  rowLabel: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  rowValue: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  placeholderText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
});
