import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../constants';
import type { Lesson, ProgressStatus } from '../models';
import { formatEstimatedDuration } from './CourseCard';

interface LessonCardProps {
  readonly lesson: Lesson;
  readonly status?: ProgressStatus;
  readonly onPress: (lesson: Lesson) => void;
}

const STATUS_BADGES: Record<
  ProgressStatus,
  { label: string; backgroundColor: string; color: string }
> = {
  not_started: {
    label: 'Not started',
    backgroundColor: COLORS.surfaceAlt,
    color: COLORS.textMuted,
  },
  in_progress: {
    label: 'In progress',
    backgroundColor: COLORS.warningLight,
    color: COLORS.warning,
  },
  completed: {
    label: 'Completed',
    backgroundColor: COLORS.successLight,
    color: COLORS.success,
  },
};

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function LessonCard({
  lesson,
  status = 'not_started',
  onPress,
}: LessonCardProps) {
  const badge = STATUS_BADGES[status];

  return (
    <Pressable
      onPress={() => onPress(lesson)}
      accessibilityRole="button"
      accessibilityLabel={`Open lesson ${lesson.lessonNumber}: ${lesson.title}, ${badge.label}`}
      style={({ pressed }) => [
        styles.card,
        status === 'completed' && styles.cardCompleted,
        pressed && styles.cardPressed,
      ]}
    >
      <View
        style={[
          styles.numberCircle,
          status === 'completed' && styles.numberCircleCompleted,
        ]}
      >
        <Text
          style={[
            styles.numberText,
            status === 'completed' && styles.numberTextCompleted,
          ]}
        >
          {status === 'completed' ? '✓' : lesson.lessonNumber}
        </Text>
      </View>

      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text style={styles.meta}>
            {capitalize(lesson.lessonType)} · {formatEstimatedDuration(lesson.estimatedMinutes)}
          </Text>
          <View style={[styles.badge, { backgroundColor: badge.backgroundColor }]}>
            <Text style={[styles.badgeText, { color: badge.color }]}>
              {badge.label}
            </Text>
          </View>
        </View>

        <Text style={styles.title}>{lesson.title}</Text>
        {lesson.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {lesson.description}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: SPACING.lg,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  cardCompleted: {
    borderColor: COLORS.success,
  },
  cardPressed: {
    opacity: 0.92,
  },
  numberCircle: {
    width: 36,
    height: 36,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
    marginTop: 2,
  },
  numberCircleCompleted: {
    backgroundColor: COLORS.successLight,
  },
  numberText: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.primaryDark,
  },
  numberTextCompleted: {
    color: COLORS.success,
  },
  content: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
    gap: SPACING.sm,
  },
  meta: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    fontWeight: '600',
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
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  description: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
});
