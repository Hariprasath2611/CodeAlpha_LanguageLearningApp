import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../constants';
import type { Vocabulary } from '../models';

interface VocabularyCardProps {
  readonly item: Vocabulary;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function VocabularyCard({ item }: VocabularyCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.termGroup}>
          <Text style={styles.term}>{item.term}</Text>
          {item.pronunciation ? (
            <Text style={styles.pronunciation}>/{item.pronunciation}/</Text>
          ) : null}
        </View>
        {item.partOfSpeech ? (
          <View style={styles.posBadge}>
            <Text style={styles.posText}>{capitalize(item.partOfSpeech)}</Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.translation}>{item.translation}</Text>

      {item.exampleSentence ? (
        <View style={styles.exampleBox}>
          <Text style={styles.exampleSentence}>{item.exampleSentence}</Text>
          {item.exampleTranslation ? (
            <Text style={styles.exampleTranslation}>{item.exampleTranslation}</Text>
          ) : null}
        </View>
      ) : null}

      <View style={styles.footerRow}>
        <Text style={styles.difficultyLabel}>Difficulty</Text>
        <View style={styles.dotsRow}>
          {[1, 2, 3, 4, 5].map((score) => (
            <View
              key={score}
              style={[
                styles.dot,
                score <= item.difficultyScore && styles.dotActive,
              ]}
            />
          ))}
        </View>
      </View>
    </View>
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
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  termGroup: {
    flex: 1,
  },
  term: {
    ...TYPOGRAPHY.subtitle,
    fontSize: 18,
    color: COLORS.textPrimary,
  },
  pronunciation: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  posBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADII.sm,
  },
  posText: {
    ...TYPOGRAPHY.label,
    color: COLORS.primaryDark,
  },
  translation: {
    ...TYPOGRAPHY.body,
    color: COLORS.primaryDark,
    fontWeight: '600',
    marginBottom: SPACING.sm,
  },
  exampleBox: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  exampleSentence: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
  },
  exampleTranslation: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  difficultyLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.border,
  },
  dotActive: {
    backgroundColor: COLORS.primary,
  },
});
