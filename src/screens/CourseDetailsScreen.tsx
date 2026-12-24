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
import type { Course, Language } from '../models';
import type { CourseService, LessonService } from '../services';
import { getUserFriendlyErrorMessage } from '../utils';

interface CourseDetailsScreenProps {
  readonly courseId: string;
  readonly courseService: CourseService;
  readonly lessonService: LessonService;
  readonly selectedLanguage: Language | null;
  readonly onViewLessons: (course: Course) => void;
  readonly onBack: () => void;
}

function capitalizeLevel(level: string): string {
  return level.charAt(0).toUpperCase() + level.slice(1);
}

export function CourseDetailsScreen({
  courseId,
  courseService,
  lessonService,
  selectedLanguage,
  onViewLessons,
  onBack,
}: CourseDetailsScreenProps) {
  const { colors, scaleFont } = usePreferences();
  const [course, setCourse] = useState<Course | null>(null);
  const [lessonCount, setLessonCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const hasValidCourseId = typeof courseId === 'string' && courseId.trim().length > 0;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadCourse = useCallback(async () => {
    if (!hasValidCourseId) {
      if (mountedRef.current) {
        setCourse(null);
        setIsLoading(false);
      }
      return;
    }

    if (mountedRef.current) {
      setIsLoading(true);
      setError(null);
    }

    try {
      const [fetchedCourse, count] = await Promise.all([
        courseService.getCourseById(courseId),
        lessonService.getLessonCount(courseId),
      ]);
      if (mountedRef.current) {
        setCourse(fetchedCourse);
        setLessonCount(count);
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
  }, [courseId, courseService, hasValidCourseId, lessonService]);

  useEffect(() => {
    if (!hasValidCourseId) {
      return undefined;
    }

    let active = true;

    Promise.all([
      courseService.getCourseById(courseId),
      lessonService.getLessonCount(courseId),
    ])
      .then(([fetchedCourse, count]) => {
        if (!active) {
          return;
        }
        setCourse(fetchedCourse);
        setLessonCount(count);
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
  }, [courseId, courseService, hasValidCourseId, lessonService]);

  if (!hasValidCourseId) {
    return (
      <EmptyStateView
        title="Course Unavailable"
        description="The requested course link is invalid."
        actionLabel="Back to Courses"
        onAction={onBack}
      />
    );
  }

  if (isLoading) {
    return <LoadingView message="Loading course details..." />;
  }

  if (error) {
    return (
      <ErrorStateView
        title="Unable to Load Course"
        message={error}
        retryLabel="Retry"
        onRetry={() => {
          void loadCourse();
        }}
      />
    );
  }

  if (!course) {
    return (
      <EmptyStateView
        title="Course Not Found"
        description="This course may have been removed or is no longer available."
        actionLabel="Back to Courses"
        onAction={onBack}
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
        {selectedLanguage && selectedLanguage.id === course.languageId ? (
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
          {course.title}
        </Text>
        <Text
          style={[
            styles.description,
            { color: colors.textSecondary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
          ]}
        >
          {course.description}
        </Text>
      </View>

      <View
        style={[
          styles.infoCard,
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
          Course Overview
        </Text>
        <View style={styles.row}>
          <Text
            style={[
              styles.label,
              { color: colors.textSecondary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
            ]}
          >
            Difficulty Level
          </Text>
          <Text
            style={[
              styles.value,
              { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
            ]}
          >
            {capitalizeLevel(course.level)}
          </Text>
        </View>
        <View style={styles.row}>
          <Text
            style={[
              styles.label,
              { color: colors.textSecondary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
            ]}
          >
            Estimated Duration
          </Text>
          <Text
            style={[
              styles.value,
              { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
            ]}
          >
            {formatEstimatedDuration(course.estimatedMinutes)}
          </Text>
        </View>
        <View style={styles.row}>
          <Text
            style={[
              styles.label,
              { color: colors.textSecondary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
            ]}
          >
            Lessons
          </Text>
          <Text
            style={[
              styles.value,
              { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
            ]}
          >
            {lessonCount}
          </Text>
        </View>
        <View style={styles.row}>
          <Text
            style={[
              styles.label,
              { color: colors.textSecondary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
            ]}
          >
            Status
          </Text>
          <Text
            style={[
              styles.value,
              { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
            ]}
          >
            {course.isActive ? 'Active' : 'Inactive'}
          </Text>
        </View>
        <View style={styles.row}>
          <Text
            style={[
              styles.label,
              { color: colors.textSecondary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
            ]}
          >
            Display Order
          </Text>
          <Text
            style={[
              styles.value,
              { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
            ]}
          >
            #{course.sortOrder}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.infoCard,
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
          Lessons
        </Text>
        <Text
          style={[
            styles.placeholder,
            { color: colors.textSecondary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
          ]}
        >
          {lessonCount > 0
            ? `This course includes ${lessonCount} structured ${lessonCount === 1 ? 'lesson' : 'lessons'} ready to study.`
            : 'No lessons have been published for this course yet.'}
        </Text>
        <Pressable
          style={[styles.primaryButton, { backgroundColor: colors.primary }]}
          onPress={() => onViewLessons(course)}
          accessibilityRole="button"
          accessibilityLabel={
            lessonCount > 0
              ? `View ${lessonCount} lessons for ${course.title}`
              : `Open lesson list for ${course.title}`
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
            {lessonCount > 0 ? 'View Lessons' : 'Open Lesson List'}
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
  eyebrow: {
    ...TYPOGRAPHY.label,
    letterSpacing: 0.8,
    marginBottom: SPACING.xs,
  },
  title: {
    ...TYPOGRAPHY.title,
    marginBottom: SPACING.sm,
  },
  description: {
    ...TYPOGRAPHY.body,
  },
  infoCard: {
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    ...TYPOGRAPHY.subtitle,
    marginBottom: SPACING.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
    gap: SPACING.md,
  },
  label: {
    ...TYPOGRAPHY.body,
  },
  value: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
  },
  placeholder: {
    ...TYPOGRAPHY.body,
    marginBottom: SPACING.md,
  },
  primaryButton: {
    minHeight: MIN_TOUCH_TARGET + 4,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    ...TYPOGRAPHY.subtitle,
  },
});
