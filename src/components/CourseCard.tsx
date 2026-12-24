import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../constants';
import type { Course, DifficultyLevel } from '../models';

interface CourseCardProps {
  readonly course: Course;
  readonly onPress: (course: Course) => void;
}

const LEVEL_STYLES: Record<
  DifficultyLevel,
  { label: string; backgroundColor: string; color: string }
> = {
  beginner: {
    label: 'Beginner',
    backgroundColor: COLORS.successLight,
    color: COLORS.success,
  },
  elementary: {
    label: 'Elementary',
    backgroundColor: COLORS.primaryLight,
    color: COLORS.primaryDark,
  },
  intermediate: {
    label: 'Intermediate',
    backgroundColor: COLORS.warningLight,
    color: COLORS.warning,
  },
  advanced: {
    label: 'Advanced',
    backgroundColor: COLORS.errorLight,
    color: COLORS.error,
  },
};

export function formatEstimatedDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder === 0 ? `${hours} hr` : `${hours} hr ${remainder} min`;
}

export function CourseCard({ course, onPress }: CourseCardProps) {
  const levelStyle = LEVEL_STYLES[course.level];

  return (
    <Pressable
      onPress={() => onPress(course)}
      accessibilityRole="button"
      accessibilityLabel={`Open ${course.title}, ${levelStyle.label} course`}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.topRow}>
        <View
          style={[
            styles.levelBadge,
            { backgroundColor: levelStyle.backgroundColor },
          ]}
        >
          <Text style={[styles.levelText, { color: levelStyle.color }]}>
            {levelStyle.label}
          </Text>
        </View>
        <Text style={styles.duration}>
          {formatEstimatedDuration(course.estimatedMinutes)}
        </Text>
      </View>

      <Text style={styles.title}>{course.title}</Text>
      {course.description ? (
        <Text style={styles.description} numberOfLines={3}>
          {course.description}
        </Text>
      ) : null}

      <View style={styles.footerRow}>
        <Text style={styles.statusText}>
          {course.isActive ? 'Available' : 'Inactive'}
        </Text>
        <Text style={styles.cta}>View details →</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: SPACING.lg,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  cardPressed: {
    opacity: 0.92,
    borderColor: COLORS.primary,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  levelBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADII.sm,
  },
  levelText: {
    ...TYPOGRAPHY.label,
  },
  duration: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  title: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  description: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
    paddingTop: SPACING.sm,
  },
  statusText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
  },
  cta: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    fontWeight: '600',
  },
});
