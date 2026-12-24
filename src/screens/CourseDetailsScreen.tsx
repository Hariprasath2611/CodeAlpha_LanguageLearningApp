import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  EmptyStateView,
  ErrorStateView,
  LoadingView,
  formatEstimatedDuration,
} from '../components';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../constants';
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
  const [course, setCourse] = useState<Course | null>(null);
  const [lessonCount, setLessonCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCourse = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [fetchedCourse, count] = await Promise.all([
        courseService.getCourseById(courseId),
        lessonService.getLessonCount(courseId),
      ]);
      setCourse(fetchedCourse);
      setLessonCount(count);
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [courseId, courseService, lessonService]);

  useEffect(() => {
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
  }, [courseId, courseService, lessonService]);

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
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.heroCard}>
        {selectedLanguage && selectedLanguage.id === course.languageId ? (
          <Text style={styles.eyebrow}>
            {selectedLanguage.flagEmoji} {selectedLanguage.name.toUpperCase()}
          </Text>
        ) : null}
        <Text style={styles.title}>{course.title}</Text>
        <Text style={styles.description}>{course.description}</Text>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.sectionTitle}>Course Overview</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Difficulty Level</Text>
          <Text style={styles.value}>{capitalizeLevel(course.level)}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Estimated Duration</Text>
          <Text style={styles.value}>
            {formatEstimatedDuration(course.estimatedMinutes)}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Lessons</Text>
          <Text style={styles.value}>{lessonCount}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Status</Text>
          <Text style={styles.value}>{course.isActive ? 'Active' : 'Inactive'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Display Order</Text>
          <Text style={styles.value}>#{course.sortOrder}</Text>
        </View>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.sectionTitle}>Lessons</Text>
        <Text style={styles.placeholder}>
          {lessonCount > 0
            ? `This course includes ${lessonCount} structured ${lessonCount === 1 ? 'lesson' : 'lessons'} ready to study.`
            : 'No lessons have been published for this course yet.'}
        </Text>
        <Pressable
          style={styles.primaryButton}
          onPress={() => onViewLessons(course)}
          accessibilityRole="button"
        >
          <Text style={styles.primaryButtonText}>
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
  eyebrow: {
    ...TYPOGRAPHY.label,
    color: COLORS.primary,
    letterSpacing: 0.8,
    marginBottom: SPACING.xs,
  },
  title: {
    ...TYPOGRAPHY.title,
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  description: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  infoCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
  },
  label: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  value: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  placeholder: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  primaryButtonText: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textOnPrimary,
  },
});
