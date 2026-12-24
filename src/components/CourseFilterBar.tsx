import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { MIN_TOUCH_TARGET, RADII, SPACING, TYPOGRAPHY } from '../constants';
import type { CourseLevelFilter } from '../hooks';
import { usePreferences } from './PreferencesProvider';

interface CourseFilterBarProps {
  readonly searchQuery: string;
  readonly selectedLevel: CourseLevelFilter;
  readonly resultCount: number;
  readonly hasActiveFilters: boolean;
  readonly onSearchChange: (query: string) => void;
  readonly onLevelChange: (level: CourseLevelFilter) => void;
  readonly onClearFilters: () => void;
}

const LEVEL_OPTIONS: readonly { value: CourseLevelFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

export function CourseFilterBar({
  searchQuery,
  selectedLevel,
  resultCount,
  hasActiveFilters,
  onSearchChange,
  onLevelChange,
  onClearFilters,
}: CourseFilterBarProps) {
  const { colors, scaleFont } = usePreferences();

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.searchRow,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <TextInput
          value={searchQuery}
          onChangeText={onSearchChange}
          placeholder="Search courses by title or topic..."
          placeholderTextColor={colors.textMuted}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          accessibilityLabel="Search courses"
          accessibilityHint="Filters courses by title or description"
          style={[
            styles.searchInput,
            { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
          ]}
        />
        {searchQuery.length > 0 ? (
          <Pressable
            onPress={() => onSearchChange('')}
            accessibilityRole="button"
            accessibilityLabel="Clear search query"
            style={styles.clearButton}
          >
            <Text
              style={[
                styles.clearButtonText,
                {
                  color: colors.primary,
                  fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
                },
              ]}
            >
              Clear
            </Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
        accessibilityRole="radiogroup"
      >
        {LEVEL_OPTIONS.map((option) => {
          const isSelected = selectedLevel === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onLevelChange(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`Filter by ${option.label} difficulty`}
              style={[
                styles.chip,
                {
                  backgroundColor: isSelected ? colors.primary : colors.surface,
                  borderColor: isSelected ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  {
                    color: isSelected ? colors.textOnPrimary : colors.textSecondary,
                    fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
                  },
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.summaryRow}>
        <Text
          style={[
            styles.countText,
            { color: colors.textMuted, fontSize: scaleFont(TYPOGRAPHY.caption.fontSize) },
          ]}
          accessibilityLiveRegion="polite"
        >
          {resultCount} {resultCount === 1 ? 'course' : 'courses'}
        </Text>
        {hasActiveFilters ? (
          <Pressable
            onPress={onClearFilters}
            accessibilityRole="button"
            accessibilityLabel="Reset course filters"
            style={styles.resetButton}
          >
            <Text
              style={[
                styles.resetText,
                {
                  color: colors.primary,
                  fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
                },
              ]}
            >
              Reset filters
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.sm,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    minHeight: MIN_TOUCH_TARGET + 4,
  },
  searchInput: {
    flex: 1,
    ...TYPOGRAPHY.body,
    paddingVertical: SPACING.md,
  },
  clearButton: {
    minHeight: MIN_TOUCH_TARGET,
    minWidth: MIN_TOUCH_TARGET,
    paddingHorizontal: SPACING.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearButtonText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
  chipsRow: {
    gap: SPACING.sm,
    paddingBottom: SPACING.sm,
  },
  chip: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADII.pill,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: MIN_TOUCH_TARGET - 8,
  },
  countText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
  resetButton: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    paddingHorizontal: SPACING.xs,
  },
  resetText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
});
