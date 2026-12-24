import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  EmptyStateView,
  ErrorStateView,
  LoadingView,
  formatEstimatedDuration,
} from '../components';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../constants';
import type { Course, Language } from '../models';
import type { CourseService } from '../services';
import { getUserFriendlyErrorMessage } from '../utils';

interface CourseDetailsScreenProps {
  readonly courseId: string;
  readonly courseService: CourseService;
  readonly selectedLanguage: Language | null;
  readonly onBack: () => void;
}

function capitalizeLevel(level: string): string {
  return level.charAt(0).toUpperCase() + level.slice(1);
}

export function CourseDetailsScreen({
  courseId,
  courseService,
  selectedLanguage,
  onBack,
}: CourseDetailsScreenProps) {
  const [course, setCourse] = useState<Course | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCourse = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await courseService.getCourseById(courseId);
      setCourse(result);
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [courseId, courseService]);

  useEffect(() => {
    let active = true;

    courseService
      .getCourseById(courseId)
      .then((result) => {
        if (!active) {
          return;
        }
        setCourse(result);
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
  }, [courseId, courseService]);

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
          <Text style={styles.label}>Status</Text>
          <Text style={styles.value}>{course.isActive ? 'Active' : 'Inactive'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Display Order</Text>
          <Text style={styles.value}>#{course.sortOrder}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Course ID</Text>
          <Text style={styles.monoValue}>{course.id}</Text>
        </View>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.sectionTitle}>Lessons</Text>
        <Text style={styles.placeholder}>
          Structured lessons, vocabulary practice, and quizzes for this course will be
          connected in upcoming milestones.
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
  monoValue: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  placeholder: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
});
