import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  EmptyStateView,
  ErrorStateView,
  LoadingView,
  formatEstimatedDuration,
  usePreferences,
} from '../components';
import { MIN_TOUCH_TARGET, RADII, SPACING, TYPOGRAPHY } from '../constants';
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
  const { colors, scaleFont } = usePreferences();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [previousLesson, setPreviousLesson] = useState<Lesson | null>(null);
  const [nextLesson, setNextLesson] = useState<Lesson | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const hasValidLessonId = typeof lessonId === 'string' && lessonId.trim().length > 0;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadLessonData = useCallback(async () => {
    if (!hasValidLessonId) {
      if (mountedRef.current) {
        setLesson(null);
        setIsLoading(false);
      }
      return;
    }

    if (mountedRef.current) {
      setIsLoading(true);
      setError(null);
    }

    try {
      const [fetchedLesson, fetchedPrevious, fetchedNext] = await Promise.all([
        lessonService.getLessonById(lessonId),
        lessonService.getPreviousLesson(lessonId),
        lessonService.getNextLesson(lessonId),
      ]);
      if (mountedRef.current) {
        setLesson(fetchedLesson);
        setPreviousLesson(fetchedPrevious);
        setNextLesson(fetchedNext);
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(getUserFriendlyErrorMessage(err));
      }
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [hasValidLessonId, lessonId, lessonService]);

  useEffect(() => {
    if (!hasValidLessonId) {
      return undefined;
    }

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
  }, [hasValidLessonId, lessonId, lessonService]);

  if (!hasValidLessonId) {
    return (
      <EmptyStateView
        title="Lesson Unavailable"
        description="The requested lesson link is invalid."
        actionLabel="Back to Lessons"
        onAction={onBack}
      />
    );
  }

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
        <View style={styles.metaTopRow}>
          <Text
            style={[
              styles.eyebrow,
              { color: colors.primary, fontSize: scaleFont(TYPOGRAPHY.label.fontSize) },
            ]}
          >
            {courseTitle ? `${courseTitle.toUpperCase()} · ` : ''}LESSON {lesson.lessonNumber}
          </Text>
          {isCompleted ? (
            <View style={[styles.badge, { backgroundColor: colors.successLight }]}>
              <Text
                style={[
                  styles.badgeText,
                  { color: colors.success, fontSize: scaleFont(TYPOGRAPHY.label.fontSize) },
                ]}
              >
                Completed
              </Text>
            </View>
          ) : completionStatus === 'in_progress' ? (
            <View style={[styles.badge, { backgroundColor: colors.warningLight }]}>
              <Text
                style={[
                  styles.badgeText,
                  { color: colors.warning, fontSize: scaleFont(TYPOGRAPHY.label.fontSize) },
                ]}
              >
                In progress
              </Text>
            </View>
          ) : null}
        </View>
        <Text
          style={[
            styles.title,
            { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.title.fontSize) },
          ]}
          accessibilityRole="header"
        >
          {lesson.title}
        </Text>
        {lesson.description ? (
          <Text
            style={[
              styles.description,
              { color: colors.textSecondary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
            ]}
          >
            {lesson.description}
          </Text>
        ) : null}
        <Text
          style={[
            styles.metaLine,
            { color: colors.textMuted, fontSize: scaleFont(TYPOGRAPHY.caption.fontSize) },
          ]}
        >
          {capitalize(lesson.lessonType)} · {capitalize(lesson.level)} ·{' '}
          {formatEstimatedDuration(lesson.estimatedMinutes)}
        </Text>
      </View>

      <View
        style={[
          styles.contentCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text
          style={[
            styles.sectionTitle,
            {
              color: colors.textPrimary,
              fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize),
            },
          ]}
          accessibilityRole="header"
        >
          Lesson Content
        </Text>
        <Text
          style={[
            styles.bodyText,
            {
              color: colors.textPrimary,
              fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
              lineHeight: scaleFont(24),
            },
          ]}
        >
          {lesson.content && lesson.content.trim().length > 0
            ? lesson.content
            : 'Detailed practice content for this lesson will be added soon.'}
        </Text>
      </View>

      {onPracticeVocabulary && vocabularyCount > 0 ? (
        <Pressable
          style={[styles.vocabButton, { borderColor: colors.primary }]}
          onPress={() => onPracticeVocabulary(lesson)}
          accessibilityRole="button"
          accessibilityLabel={`Practice ${vocabularyCount} vocabulary items from this lesson`}
        >
          <Text
            style={[
              styles.vocabButtonText,
              {
                color: colors.primary,
                fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize),
              },
            ]}
          >
            Practice Lesson Vocabulary ({vocabularyCount})
          </Text>
        </Pressable>
      ) : null}

      {progressError ? (
        <View
          style={[styles.progressErrorBanner, { backgroundColor: colors.errorLight }]}
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
        >
          <Text
            style={[
              styles.progressErrorText,
              { color: colors.error, fontSize: scaleFont(TYPOGRAPHY.caption.fontSize) },
            ]}
          >
            {progressError}
          </Text>
        </View>
      ) : null}

      {onMarkCompleted ? (
        <Pressable
          style={[
            styles.completeButton,
            {
              backgroundColor: isCompleted ? colors.successLight : colors.primary,
              borderColor: isCompleted ? colors.success : colors.primary,
              borderWidth: isCompleted ? 1 : 0,
              opacity: isUpdatingProgress ? 0.7 : 1,
            },
          ]}
          disabled={isCompleted || isUpdatingProgress}
          onPress={() => {
            void onMarkCompleted(lesson);
          }}
          accessibilityRole="button"
          accessibilityState={{ disabled: isCompleted || isUpdatingProgress }}
          accessibilityLabel={
            isCompleted ? 'Lesson already completed' : 'Mark lesson as completed'
          }
        >
          <Text
            style={[
              styles.completeButtonText,
              {
                color: isCompleted ? colors.success : colors.textOnPrimary,
                fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize),
              },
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
          style={[
            styles.navButton,
            {
              backgroundColor: previousLesson ? colors.surface : colors.surfaceAlt,
              borderColor: colors.border,
              opacity: previousLesson ? 1 : 0.7,
            },
          ]}
          disabled={!previousLesson}
          onPress={() => {
            if (previousLesson) {
              onNavigateToLesson(previousLesson);
            }
          }}
          accessibilityRole="button"
          accessibilityState={{ disabled: !previousLesson }}
          accessibilityLabel={
            previousLesson
              ? `Previous lesson: ${previousLesson.title}`
              : 'No previous lesson, this is the first lesson'
          }
        >
          <Text
            style={[
              styles.navLabel,
              { color: colors.primary, fontSize: scaleFont(TYPOGRAPHY.label.fontSize) },
            ]}
          >
            ← Previous
          </Text>
          <Text
            style={[
              styles.navTitle,
              {
                color: previousLesson ? colors.textPrimary : colors.textMuted,
                fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
              },
            ]}
            numberOfLines={1}
          >
            {previousLesson ? previousLesson.title : 'First lesson'}
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.navButton,
            styles.navButtonRight,
            {
              backgroundColor: nextLesson ? colors.surface : colors.surfaceAlt,
              borderColor: colors.border,
              opacity: nextLesson ? 1 : 0.7,
            },
          ]}
          disabled={!nextLesson}
          onPress={() => {
            if (nextLesson) {
              onNavigateToLesson(nextLesson);
            }
          }}
          accessibilityRole="button"
          accessibilityState={{ disabled: !nextLesson }}
          accessibilityLabel={
            nextLesson
              ? `Next lesson: ${nextLesson.title}`
              : 'No next lesson, this is the final lesson'
          }
        >
          <Text
            style={[
              styles.navLabel,
              styles.textRight,
              { color: colors.primary, fontSize: scaleFont(TYPOGRAPHY.label.fontSize) },
            ]}
          >
            Next →
          </Text>
          <Text
            style={[
              styles.navTitle,
              styles.textRight,
              {
                color: nextLesson ? colors.textPrimary : colors.textMuted,
                fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
              },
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
  },
  content: {
    padding: SPACING.xl,
  },
  heroCard: {
    borderRadius: RADII.lg,
    padding: SPACING.xl,
    borderWidth: 1,
    marginBottom: SPACING.lg,
  },
  metaTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: SPACING.xs,
    gap: SPACING.sm,
  },
  eyebrow: {
    ...TYPOGRAPHY.label,
    letterSpacing: 0.8,
    flexShrink: 1,
  },
  badge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADII.sm,
  },
  badgeText: {
    ...TYPOGRAPHY.label,
  },
  title: {
    ...TYPOGRAPHY.title,
    marginBottom: SPACING.xs,
  },
  description: {
    ...TYPOGRAPHY.body,
    marginBottom: SPACING.sm,
  },
  metaLine: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
  contentCard: {
    borderRadius: RADII.lg,
    padding: SPACING.xl,
    borderWidth: 1,
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    ...TYPOGRAPHY.subtitle,
    marginBottom: SPACING.md,
  },
  bodyText: {
    ...TYPOGRAPHY.body,
  },
  vocabButton: {
    minHeight: MIN_TOUCH_TARGET + 4,
    borderWidth: 1.5,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  vocabButtonText: {
    ...TYPOGRAPHY.subtitle,
  },
  progressErrorBanner: {
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  progressErrorText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
  completeButton: {
    minHeight: MIN_TOUCH_TARGET + 8,
    paddingVertical: SPACING.lg,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  completeButtonText: {
    ...TYPOGRAPHY.subtitle,
  },
  navCard: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  navButton: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET + 12,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    justifyContent: 'center',
  },
  navButtonRight: {
    alignItems: 'flex-end',
  },
  navLabel: {
    ...TYPOGRAPHY.label,
    marginBottom: 2,
  },
  navTitle: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
  textRight: {
    textAlign: 'right',
  },
});
