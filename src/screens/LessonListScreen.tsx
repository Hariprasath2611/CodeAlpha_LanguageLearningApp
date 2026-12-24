import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  EmptyStateView,
  ErrorStateView,
  LessonCard,
  LoadingView,
  usePreferences,
} from '../components';
import { MIN_TOUCH_TARGET, RADII, SPACING, TYPOGRAPHY } from '../constants';
import { useCourseLessons, type LessonStatusMap } from '../hooks';
import type { Lesson } from '../models';
import type { LessonService } from '../services';
import { buildProgressAccessibilityLabel } from '../utils';

interface LessonListScreenProps {
  readonly courseId: string;
  readonly courseTitle?: string;
  readonly lessonService: LessonService;
  readonly loadStatusMap?: () => Promise<LessonStatusMap>;
  readonly onSelectLesson: (lesson: Lesson) => void;
}

export function LessonListScreen({
  courseId,
  courseTitle,
  lessonService,
  loadStatusMap,
  onSelectLesson,
}: LessonListScreenProps) {
  const { colors, scaleFont } = usePreferences();
  const hasValidCourseId = typeof courseId === 'string' && courseId.trim().length > 0;

  const {
    lessons,
    statusMap,
    completedCount,
    totalCount,
    resumeLesson,
    isLoading,
    hasLoaded,
    error,
    refresh,
  } = useCourseLessons(lessonService, courseId, loadStatusMap);

  if (!hasValidCourseId) {
    return (
      <EmptyStateView
        title="Course Unavailable"
        description="The requested course lessons link is invalid."
      />
    );
  }

  if (!hasLoaded && isLoading) {
    return <LoadingView message="Loading course lessons..." />;
  }

  if (error && lessons.length === 0) {
    return (
      <ErrorStateView
        title="Unable to Load Lessons"
        message={error}
        retryLabel="Retry"
        onRetry={() => {
          void refresh();
        }}
      />
    );
  }

  if (lessons.length === 0) {
    return (
      <EmptyStateView
        title="No Lessons Available"
        description="Lessons for this course have not been added yet."
        actionLabel="Refresh"
        onAction={() => {
          void refresh();
        }}
      />
    );
  }

  const progressPercent =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text
          style={[
            styles.eyebrow,
            { color: colors.primary, fontSize: scaleFont(TYPOGRAPHY.label.fontSize) },
          ]}
        >
          {courseTitle ? courseTitle.toUpperCase() : 'COURSE LESSONS'}
        </Text>
        <Text
          style={[
            styles.title,
            { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.title.fontSize) },
          ]}
          accessibilityRole="header"
        >
          Lessons
        </Text>

        <View
          style={styles.progressSummary}
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={buildProgressAccessibilityLabel(
            completedCount,
            totalCount,
            'lessons',
          )}
        >
          <View style={styles.progressHeader}>
            <Text
              style={[
                styles.progressLabel,
                {
                  color: colors.textSecondary,
                  fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
                },
              ]}
            >
              {completedCount} of {totalCount} completed
            </Text>
            <Text
              style={[
                styles.progressPercent,
                {
                  color: colors.primaryDark,
                  fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
                },
              ]}
            >
              {progressPercent}%
            </Text>
          </View>
          <View
            style={[styles.progressTrack, { backgroundColor: colors.surfaceAlt }]}
          >
            <View
              style={[
                styles.progressFill,
                { width: `${progressPercent}%`, backgroundColor: colors.primary },
              ]}
            />
          </View>
        </View>

        {resumeLesson ? (
          <Pressable
            style={[styles.resumeButton, { backgroundColor: colors.primary }]}
            onPress={() => onSelectLesson(resumeLesson)}
            accessibilityRole="button"
            accessibilityLabel={
              completedCount > 0
                ? `Resume learning at lesson ${resumeLesson.lessonNumber}: ${resumeLesson.title}`
                : `Start learning at lesson ${resumeLesson.lessonNumber}: ${resumeLesson.title}`
            }
          >
            <Text
              style={[
                styles.resumeButtonText,
                {
                  color: colors.textOnPrimary,
                  fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize),
                },
              ]}
            >
              {completedCount > 0
                ? `Resume: Lesson ${resumeLesson.lessonNumber}`
                : `Start Lesson ${resumeLesson.lessonNumber}`}
            </Text>
          </Pressable>
        ) : null}
      </View>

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

      <FlatList
        data={lessons}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshing={isLoading}
        onRefresh={() => {
          void refresh();
        }}
        renderItem={({ item }) => (
          <LessonCard
            lesson={item}
            status={statusMap[item.id] ?? 'not_started'}
            onPress={onSelectLesson}
          />
        )}
      />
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
  progressSummary: {
    marginBottom: SPACING.md,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  progressLabel: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
  progressPercent: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
  },
  progressTrack: {
    height: 8,
    borderRadius: RADII.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADII.pill,
  },
  resumeButton: {
    minHeight: MIN_TOUCH_TARGET + 4,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumeButtonText: {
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
