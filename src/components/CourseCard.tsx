import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MIN_TOUCH_TARGET, RADII, SPACING, TYPOGRAPHY } from '../constants';
import type { Course, DifficultyLevel } from '../models';
import { usePreferences } from './PreferencesProvider';

interface CourseCardProps {
  readonly course: Course;
  readonly onPress: (course: Course) => void;
}

export function formatEstimatedDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder === 0 ? `${hours} hr` : `${hours} hr ${remainder} min`;
}

function getLevelMeta(
  level: DifficultyLevel,
  colors: ReturnType<typeof usePreferences>['colors'],
): { label: string; backgroundColor: string; color: string } {
  switch (level) {
    case 'beginner':
      return { label: 'Beginner', backgroundColor: colors.successLight, color: colors.success };
    case 'elementary':
      return {
        label: 'Elementary',
        backgroundColor: colors.primaryLight,
        color: colors.primaryDark,
      };
    case 'intermediate':
      return {
        label: 'Intermediate',
        backgroundColor: colors.warningLight,
        color: colors.warning,
      };
    case 'advanced':
      return { label: 'Advanced', backgroundColor: colors.errorLight, color: colors.error };
  }
}

export function CourseCard({ course, onPress }: CourseCardProps) {
  const { colors, scaleFont } = usePreferences();
  const levelStyle = getLevelMeta(course.level, colors);
  const durationLabel = formatEstimatedDuration(course.estimatedMinutes);

  return (
    <Pressable
      onPress={() => onPress(course)}
      accessibilityRole="button"
      accessibilityLabel={`${course.title}, ${levelStyle.label}, ${durationLabel}`}
      accessibilityHint="Opens course details and lessons"
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: pressed ? colors.primary : colors.border,
          opacity: pressed ? 0.92 : 1,
        },
      ]}
    >
      <View style={styles.topRow}>
        <View
          style={[
            styles.levelBadge,
            { backgroundColor: levelStyle.backgroundColor },
          ]}
        >
          <Text
            style={[
              styles.levelText,
              { color: levelStyle.color, fontSize: scaleFont(TYPOGRAPHY.label.fontSize) },
            ]}
          >
            {levelStyle.label}
          </Text>
        </View>
        <Text
          style={[
            styles.duration,
            {
              color: colors.textMuted,
              fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
            },
          ]}
        >
          {durationLabel}
        </Text>
      </View>

      <Text
        style={[
          styles.title,
          { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize) },
        ]}
      >
        {course.title}
      </Text>
      {course.description ? (
        <Text
          style={[
            styles.description,
            {
              color: colors.textSecondary,
              fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
            },
          ]}
          numberOfLines={3}
        >
          {course.description}
        </Text>
      ) : null}

      <View style={[styles.footerRow, { borderTopColor: colors.surfaceAlt }]}>
        <Text
          style={[
            styles.statusText,
            {
              color: colors.textMuted,
              fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
            },
          ]}
        >
          {course.isActive ? 'Available' : 'Inactive'}
        </Text>
        <Text
          style={[
            styles.cta,
            { color: colors.primary, fontSize: scaleFont(TYPOGRAPHY.caption.fontSize) },
          ]}
        >
          View details →
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: MIN_TOUCH_TARGET + 40,
    padding: SPACING.lg,
    borderRadius: RADII.lg,
    borderWidth: 1,
    marginBottom: SPACING.md,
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
    fontWeight: '600',
  },
  title: {
    ...TYPOGRAPHY.subtitle,
    marginBottom: SPACING.xs,
  },
  description: {
    ...TYPOGRAPHY.body,
    marginBottom: SPACING.md,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: SPACING.sm,
  },
  statusText: {
    ...TYPOGRAPHY.caption,
  },
  cta: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
});
