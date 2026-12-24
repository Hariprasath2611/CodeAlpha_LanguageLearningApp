import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import {
  CourseCard,
  CourseFilterBar,
  EmptyStateView,
  ErrorStateView,
  LoadingView,
} from '../components';
import { COLORS, SPACING, TYPOGRAPHY } from '../constants';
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
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>
          {selectedLanguage.flagEmoji} {selectedLanguage.name.toUpperCase()}
        </Text>
        <Text style={styles.title}>Discover Courses</Text>
        <Text style={styles.subtitle}>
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
        <View style={styles.errorBanner} accessibilityRole="alert">
          <Text style={styles.errorText}>{error}</Text>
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
    marginBottom: SPACING.xs,
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  errorBanner: {
    marginHorizontal: SPACING.xl,
    marginBottom: SPACING.md,
    padding: SPACING.md,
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
