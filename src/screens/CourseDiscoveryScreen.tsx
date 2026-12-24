import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import {
  CourseCard,
  CourseFilterBar,
  EmptyStateView,
  ErrorStateView,
  LoadingView,
  usePreferences,
} from '../components';
import { RADII, SPACING, TYPOGRAPHY } from '../constants';
import { useCourseDiscovery } from '../hooks';
import type { Course, Language } from '../models';
import type { CourseService } from '../services';

interface CourseDiscoveryScreenProps {
  readonly courseService: CourseService;
  readonly selectedLanguage: Language | null;
  readonly onSelectCourse: (course: Course) => void;
  readonly onChooseLanguage: () => void;
}

export function CourseDiscoveryScreen({
  courseService,
  selectedLanguage,
  onSelectCourse,
  onChooseLanguage,
}: CourseDiscoveryScreenProps) {
  const { colors, scaleFont } = usePreferences();
  const {
    courses,
    isLoading,
    hasLoaded,
    error,
    searchQuery,
    selectedLevel,
    hasActiveFilters,
    setSearchQuery,
    setSelectedLevel,
    clearFilters,
    refresh,
  } = useCourseDiscovery(courseService, selectedLanguage?.id ?? null);

  if (!selectedLanguage) {
    return (
      <EmptyStateView
        title="No Language Selected"
        description="Choose a learning language first to discover matching courses."
        actionLabel="Select Language"
        onAction={onChooseLanguage}
      />
    );
  }

  if (!hasLoaded && isLoading) {
    return <LoadingView message={`Loading ${selectedLanguage.name} courses...`} />;
  }

  if (error && courses.length === 0 && !hasActiveFilters) {
    return (
      <ErrorStateView
        title="Unable to Load Courses"
        message={error}
        retryLabel="Retry"
        onRetry={() => {
          void refresh();
        }}
      />
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text
          style={[
            styles.eyebrow,
            { color: colors.primary, fontSize: scaleFont(TYPOGRAPHY.label.fontSize) },
          ]}
        >
          {selectedLanguage.flagEmoji} {selectedLanguage.name.toUpperCase()}
        </Text>
        <Text
          style={[
            styles.title,
            { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.title.fontSize) },
          ]}
          accessibilityRole="header"
        >
          Discover Courses
        </Text>
        <Text
          style={[
            styles.subtitle,
            { color: colors.textSecondary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
          ]}
        >
          Explore structured courses tailored to {selectedLanguage.name}.
        </Text>
      </View>

      <CourseFilterBar
        searchQuery={searchQuery}
        selectedLevel={selectedLevel}
        resultCount={courses.length}
        hasActiveFilters={hasActiveFilters}
        onSearchChange={setSearchQuery}
        onLevelChange={setSelectedLevel}
        onClearFilters={clearFilters}
      />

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

      {courses.length === 0 ? (
        hasActiveFilters ? (
          <EmptyStateView
            title="No Matching Courses"
            description="Try a different search term or difficulty filter to see available courses."
            actionLabel="Clear Filters"
            onAction={clearFilters}
          />
        ) : (
          <EmptyStateView
            title={`No ${selectedLanguage.name} Courses Yet`}
            description="Courses for this language will appear here once added."
            actionLabel="Refresh"
            onAction={() => {
              void refresh();
            }}
          />
        )
      ) : (
        <FlatList
          data={courses}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          refreshing={isLoading}
          onRefresh={() => {
            void refresh();
          }}
          renderItem={({ item }) => (
            <CourseCard course={item} onPress={onSelectCourse} />
          )}
        />
      )}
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
    marginBottom: SPACING.xs,
  },
  subtitle: {
    ...TYPOGRAPHY.body,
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
