import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../constants';
import type { PartOfSpeechFilter } from '../hooks';

interface VocabularyFilterBarProps {
  readonly searchQuery: string;
  readonly selectedPartOfSpeech: PartOfSpeechFilter;
  readonly resultCount: number;
  readonly hasActiveFilters: boolean;
  readonly onSearchChange: (query: string) => void;
  readonly onPartOfSpeechChange: (pos: PartOfSpeechFilter) => void;
  readonly onClearFilters: () => void;
}

const POS_OPTIONS: readonly { value: PartOfSpeechFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'phrase', label: 'Phrases' },
  { value: 'noun', label: 'Nouns' },
  { value: 'verb', label: 'Verbs' },
  { value: 'interjection', label: 'Greetings' },
  { value: 'adjective', label: 'Adjectives' },
  { value: 'number', label: 'Numbers' },
];

export function VocabularyFilterBar({
  searchQuery,
  selectedPartOfSpeech,
  resultCount,
  hasActiveFilters,
  onSearchChange,
  onPartOfSpeechChange,
  onClearFilters,
}: VocabularyFilterBarProps) {
  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <TextInput
          value={searchQuery}
          onChangeText={onSearchChange}
          placeholder="Search terms, translations, or examples..."
          placeholderTextColor={COLORS.textMuted}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          accessibilityLabel="Search vocabulary"
          style={styles.searchInput}
        />
        {searchQuery.length > 0 ? (
          <Pressable
            onPress={() => onSearchChange('')}
            accessibilityRole="button"
            style={styles.clearButton}
          >
            <Text style={styles.clearButtonText}>Clear</Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        {POS_OPTIONS.map((option) => {
          const isSelected = selectedPartOfSpeech === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onPartOfSpeechChange(option.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              style={[styles.chip, isSelected && styles.chipSelected]}
            >
              <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.summaryRow}>
        <Text style={styles.countText}>
          {resultCount} {resultCount === 1 ? 'word' : 'words'}
        </Text>
        {hasActiveFilters ? (
          <Pressable onPress={onClearFilters} accessibilityRole="button">
            <Text style={styles.resetText}>Reset filters</Text>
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
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  searchInput: {
    flex: 1,
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    paddingVertical: SPACING.md,
  },
  clearButton: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  clearButtonText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    fontWeight: '600',
  },
  chipsRow: {
    gap: SPACING.sm,
    paddingBottom: SPACING.sm,
  },
  chip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: COLORS.textOnPrimary,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xs,
  },
  countText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  resetText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    fontWeight: '600',
  },
});
