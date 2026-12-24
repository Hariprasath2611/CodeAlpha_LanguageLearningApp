import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MIN_TOUCH_TARGET, RADII, SPACING, TYPOGRAPHY } from '../constants';
import type { Lesson, ProgressStatus } from '../models';
import { formatEstimatedDuration } from './CourseCard';
import { usePreferences } from './PreferencesProvider';

interface LessonCardProps {
  readonly lesson: Lesson;
  readonly status?: ProgressStatus;
  readonly onPress: (lesson: Lesson) => void;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function getStatusBadge(
  status: ProgressStatus,
  colors: ReturnType<typeof usePreferences>['colors'],
): { label: string; backgroundColor: string; color: string } {
  switch (status) {
    case 'completed':
      return {
        label: 'Completed',
        backgroundColor: colors.successLight,
        color: colors.success,
      };
    case 'in_progress':
      return {
        label: 'In progress',
        backgroundColor: colors.warningLight,
        color: colors.warning,
      };
    default:
      return {
        label: 'Not started',
        backgroundColor: colors.surfaceAlt,
        color: colors.textMuted,
      };
  }
}

export function LessonCard({
  lesson,
  status = 'not_started',
  onPress,
}: LessonCardProps) {
  const { colors, scaleFont } = usePreferences();
  const badge = getStatusBadge(status, colors);
  const durationLabel = formatEstimatedDuration(lesson.estimatedMinutes);

  return (
    <Pressable
      onPress={() => onPress(lesson)}
      accessibilityRole="button"
      accessibilityLabel={`Lesson ${lesson.lessonNumber}: ${lesson.title}, ${badge.label}, ${durationLabel}`}
      accessibilityHint="Opens lesson content and practice options"
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor:
            status === 'completed'
              ? colors.success
              : pressed
                ? colors.primary
                : colors.border,
          opacity: pressed ? 0.92 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.numberCircle,
          {
            backgroundColor:
              status === 'completed' ? colors.successLight : colors.primaryLight,
          },
        ]}
        accessible={false}
      >
        <Text
          style={[
            styles.numberText,
            {
              color: status === 'completed' ? colors.success : colors.primaryDark,
              fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize),
            },
          ]}
        >
          {status === 'completed' ? '✓' : lesson.lessonNumber}
        </Text>
      </View>

      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text
            style={[
              styles.meta,
              {
                color: colors.textMuted,
                fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
              },
            ]}
          >
            {capitalize(lesson.lessonType)} · {durationLabel}
          </Text>
          <View style={[styles.badge, { backgroundColor: badge.backgroundColor }]}>
            <Text
              style={[
                styles.badgeText,
                { color: badge.color, fontSize: scaleFont(TYPOGRAPHY.label.fontSize) },
              ]}
            >
              {badge.label}
            </Text>
          </View>
        </View>

        <Text
          style={[
            styles.title,
            {
              color: colors.textPrimary,
              fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize),
            },
          ]}
        >
          {lesson.title}
        </Text>
        {lesson.description ? (
          <Text
            style={[
              styles.description,
              {
                color: colors.textSecondary,
                fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
              },
            ]}
            numberOfLines={2}
          >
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
    minHeight: MIN_TOUCH_TARGET + 28,
    padding: SPACING.lg,
    borderRadius: RADII.lg,
    borderWidth: 1,
    marginBottom: SPACING.md,
  },
  numberCircle: {
    width: 36,
    height: 36,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
    marginTop: 2,
  },
  numberText: {
    ...TYPOGRAPHY.subtitle,
  },
  content: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: SPACING.xs,
    gap: SPACING.sm,
  },
  meta: {
    ...TYPOGRAPHY.caption,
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
    marginBottom: 2,
  },
  description: {
    ...TYPOGRAPHY.caption,
  },
});
