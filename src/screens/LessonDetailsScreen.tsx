import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  EmptyStateView,
  ErrorStateView,
  LoadingView,
  formatEstimatedDuration,
} from '../components';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../constants';
import type { Lesson, ProgressStatus } from '../models';
import type { LessonService } from '../services';
import { getUserFriendlyErrorMessage } from '../utils';

interface LessonDetailsScreenProps {
  readonly lessonId: string;
  readonly courseTitle?: string;
  readonly lessonService: LessonService;
  readonly completionStatus?: ProgressStatus;
  readonly isUpdatingProgress?: boolean;
  readonly progressError?: string | null;
  readonly vocabularyCount?: number;
  readonly onMarkCompleted?: (lesson: Lesson) => Promise<void>;
  readonly onPracticeVocabulary?: (lesson: Lesson) => void;
  readonly onNavigateToLesson: (lesson: Lesson) => void;
  readonly onBack: () => void;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function LessonDetailsScreen({
  lessonId,
  courseTitle,
  lessonService,
  completionStatus = 'not_started',
  isUpdatingProgress = false,
  progressError = null,
  vocabularyCount = 0,
  onMarkCompleted,
  onPracticeVocabulary,
  onNavigateToLesson,
  onBack,
}: LessonDetailsScreenProps) {
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [previousLesson, setPreviousLesson] = useState<Lesson | null>(null);
  const [nextLesson, setNextLesson] = useState<Lesson | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLessonData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [fetchedLesson, fetchedPrevious, fetchedNext] = await Promise.all([
        lessonService.getLessonById(lessonId),
        lessonService.getPreviousLesson(lessonId),
        lessonService.getNextLesson(lessonId),
      ]);
      setLesson(fetchedLesson);
      setPreviousLesson(fetchedPrevious);
      setNextLesson(fetchedNext);
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [lessonId, lessonService]);

  useEffect(() => {
    let active = true;

    Promise.all([
      lessonService.getLessonById(lessonId),
      lessonService.getPreviousLesson(lessonId),
      lessonService.getNextLesson(lessonId),
    ])
      .then(([fetchedLesson, fetchedPrevious, fetchedNext]) => {
        if (!active) {
          return;
        }
        setLesson(fetchedLesson);
        setPreviousLesson(fetchedPrevious);
        setNextLesson(fetchedNext);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) {
          return;
        }
        setError(getUserFriendlyErrorMessage(err));
      })
      .finally(() => {
        if (!active) {
          return;
        }
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [lessonId, lessonService]);

  if (isLoading) {
    return <LoadingView message="Loading lesson..." />;
  }

  if (error) {
    return (
      <ErrorStateView
        title="Unable to Load Lesson"
        message={error}
        retryLabel="Retry"
        onRetry={() => {
          void loadLessonData();
        }}
      />
    );
  }

  if (!lesson) {
    return (
      <EmptyStateView
        title="Lesson Unavailable"
        description="This lesson may have been removed or is not currently available."
        actionLabel="Back to Lessons"
        onAction={onBack}
      />
    );
  }

  const isCompleted = completionStatus === 'completed';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.heroCard}>
        <View style={styles.metaTopRow}>
          <Text style={styles.eyebrow}>
            {courseTitle ? `${courseTitle.toUpperCase()} · ` : ''}LESSON {lesson.lessonNumber}
          </Text>
          {isCompleted ? (
            <View style={styles.completedBadge}>
              <Text style={styles.completedBadgeText}>Completed</Text>
            </View>
          ) : completionStatus === 'in_progress' ? (
            <View style={styles.inProgressBadge}>
              <Text style={styles.inProgressBadgeText}>In progress</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.title}>{lesson.title}</Text>
        {lesson.description ? (
          <Text style={styles.description}>{lesson.description}</Text>
        ) : null}
        <Text style={styles.metaLine}>
          {capitalize(lesson.lessonType)} · {capitalize(lesson.level)} ·{' '}
          {formatEstimatedDuration(lesson.estimatedMinutes)}
        </Text>
      </View>

      <View style={styles.contentCard}>
        <Text style={styles.sectionTitle}>Lesson Content</Text>
        <Text style={styles.bodyText}>
          {lesson.content && lesson.content.trim().length > 0
            ? lesson.content
            : 'Detailed practice content for this lesson will be added soon.'}
        </Text>
      </View>

      {onPracticeVocabulary && vocabularyCount > 0 ? (
        <Pressable
          style={styles.vocabButton}
          onPress={() => onPracticeVocabulary(lesson)}
          accessibilityRole="button"
        >
          <Text style={styles.vocabButtonText}>
            Practice Lesson Vocabulary ({vocabularyCount})
          </Text>
        </Pressable>
      ) : null}

      {progressError ? (
        <View style={styles.progressErrorBanner} accessibilityRole="alert">
          <Text style={styles.progressErrorText}>{progressError}</Text>
        </View>
      ) : null}

      {onMarkCompleted ? (
        <Pressable
          style={[
            styles.completeButton,
            isCompleted && styles.completeButtonDone,
            isUpdatingProgress && styles.buttonDisabled,
          ]}
          disabled={isCompleted || isUpdatingProgress}
          onPress={() => {
            void onMarkCompleted(lesson);
          }}
          accessibilityRole="button"
        >
          <Text
            style={[
              styles.completeButtonText,
              isCompleted && styles.completeButtonTextDone,
            ]}
          >
            {isCompleted
              ? 'Lesson Completed ✓'
              : isUpdatingProgress
                ? 'Saving progress...'
                : 'Mark as Completed'}
          </Text>
        </Pressable>
      ) : null}

      <View style={styles.navCard}>
        <Pressable
          style={[styles.navButton, !previousLesson && styles.navButtonDisabled]}
          disabled={!previousLesson}
          onPress={() => {
            if (previousLesson) {
              onNavigateToLesson(previousLesson);
            }
          }}
          accessibilityRole="button"
          accessibilityState={{ disabled: !previousLesson }}
        >
          <Text style={styles.navLabel}>← Previous</Text>
          <Text
            style={[styles.navTitle, !previousLesson && styles.navTitleDisabled]}
            numberOfLines={1}
          >
            {previousLesson ? previousLesson.title : 'First lesson'}
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.navButton,
            styles.navButtonRight,
            !nextLesson && styles.navButtonDisabled,
          ]}
          disabled={!nextLesson}
          onPress={() => {
            if (nextLesson) {
              onNavigateToLesson(nextLesson);
            }
          }}
          accessibilityRole="button"
          accessibilityState={{ disabled: !nextLesson }}
        >
          <Text style={[styles.navLabel, styles.textRight]}>Next →</Text>
          <Text
            style={[
              styles.navTitle,
              styles.textRight,
              !nextLesson && styles.navTitleDisabled,
            ]}
            numberOfLines={1}
          >
            {nextLesson ? nextLesson.title : 'Final lesson'}
          </Text>
        </Pressable>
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
    marginBottom: SPACING.lg,
  },
  metaTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
    gap: SPACING.sm,
  },
  eyebrow: {
    ...TYPOGRAPHY.label,
    color: COLORS.primary,
    letterSpacing: 0.8,
    flexShrink: 1,
  },
  completedBadge: {
    backgroundColor: COLORS.successLight,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADII.sm,
  },
  completedBadgeText: {
    ...TYPOGRAPHY.label,
    color: COLORS.success,
  },
  inProgressBadge: {
    backgroundColor: COLORS.warningLight,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADII.sm,
  },
  inProgressBadgeText: {
    ...TYPOGRAPHY.label,
    color: COLORS.warning,
  },
  title: {
    ...TYPOGRAPHY.title,
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  description: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  metaLine: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  contentCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  bodyText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    lineHeight: 24,
  },
  completeButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.lg,
    borderRadius: RADII.md,
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  vocabButton: {
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  vocabButtonText: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.primary,
  },
  progressErrorBanner: {
    backgroundColor: COLORS.errorLight,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  progressErrorText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.error,
    fontWeight: '600',
  },
  completeButtonDone: {
    backgroundColor: COLORS.successLight,
    borderWidth: 1,
    borderColor: COLORS.success,
  },
  buttonDisabled: {
    opacity: 0.8,
  },
  completeButtonText: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textOnPrimary,
  },
  completeButtonTextDone: {
    color: COLORS.success,
  },
  navCard: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  navButton: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  navButtonRight: {
    alignItems: 'flex-end',
  },
  navButtonDisabled: {
    backgroundColor: COLORS.surfaceAlt,
    borderColor: COLORS.border,
    opacity: 0.7,
  },
  navLabel: {
    ...TYPOGRAPHY.label,
    color: COLORS.primary,
    marginBottom: 2,
  },
  navTitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  navTitleDisabled: {
    color: COLORS.textMuted,
  },
  textRight: {
    textAlign: 'right',
  },
});
