import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  EmptyStateView,
  ErrorStateView,
  LessonCard,
  LoadingView,
} from '../components';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../constants';
import { useCourseLessons, type LessonStatusMap } from '../hooks';
import type { Lesson } from '../models';
import type { LessonService } from '../services';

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
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>
          {courseTitle ? courseTitle.toUpperCase() : 'COURSE LESSONS'}
        </Text>
        <Text style={styles.title}>Lessons</Text>

        <View style={styles.progressSummary}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>
              {completedCount} of {totalCount} completed
            </Text>
            <Text style={styles.progressPercent}>{progressPercent}%</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
          </View>
        </View>

        {resumeLesson ? (
          <Pressable
            style={styles.resumeButton}
            onPress={() => onSelectLesson(resumeLesson)}
            accessibilityRole="button"
          >
            <Text style={styles.resumeButtonText}>
              {completedCount > 0
                ? `Resume: Lesson ${resumeLesson.lessonNumber}`
                : `Start Lesson ${resumeLesson.lessonNumber}`}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <View style={styles.errorBanner} accessibilityRole="alert">
          <Text style={styles.errorText}>{error}</Text>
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
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  progressPercent: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    fontWeight: '700',
  },
  progressTrack: {
    height: 8,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceAlt,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADII.pill,
    backgroundColor: COLORS.primary,
  },
  resumeButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  resumeButtonText: {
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
