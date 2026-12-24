import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { RADII, SPACING, TYPOGRAPHY } from '../constants';
import type { Vocabulary } from '../models';
import { usePreferences } from './PreferencesProvider';

interface VocabularyCardProps {
  readonly item: Vocabulary;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function VocabularyCard({ item }: VocabularyCardProps) {
  const { colors, scaleFont } = usePreferences();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
      accessible
      accessibilityLabel={`${item.term}, translates to ${item.translation}${item.partOfSpeech ? `, ${item.partOfSpeech}` : ''}, difficulty ${item.difficultyScore} out of 5`}
    >
      <View style={styles.topRow}>
        <View style={styles.termGroup}>
          <Text
            style={[
              styles.term,
              { color: colors.textPrimary, fontSize: scaleFont(18) },
            ]}
          >
            {item.term}
          </Text>
          {item.pronunciation ? (
            <Text
              style={[
                styles.pronunciation,
                {
                  color: colors.textMuted,
                  fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
                },
              ]}
            >
              /{item.pronunciation}/
            </Text>
          ) : null}
        </View>
        {item.partOfSpeech ? (
          <View style={[styles.posBadge, { backgroundColor: colors.primaryLight }]}>
            <Text
              style={[
                styles.posText,
                {
                  color: colors.primaryDark,
                  fontSize: scaleFont(TYPOGRAPHY.label.fontSize),
                },
              ]}
            >
              {capitalize(item.partOfSpeech)}
            </Text>
          </View>
        ) : null}
      </View>

      <Text
        style={[
          styles.translation,
          { color: colors.primaryDark, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
        ]}
      >
        {item.translation}
      </Text>

      {item.exampleSentence ? (
        <View style={[styles.exampleBox, { backgroundColor: colors.surfaceAlt }]}>
          <Text
            style={[
              styles.exampleSentence,
              {
                color: colors.textPrimary,
                fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
              },
            ]}
          >
            {item.exampleSentence}
          </Text>
          {item.exampleTranslation ? (
            <Text
              style={[
                styles.exampleTranslation,
                {
                  color: colors.textSecondary,
                  fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
                },
              ]}
            >
              {item.exampleTranslation}
            </Text>
          ) : null}
        </View>
      ) : null}

      <View style={styles.footerRow}>
        <Text
          style={[
            styles.difficultyLabel,
            {
              color: colors.textMuted,
              fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
            },
          ]}
        >
          Difficulty {item.difficultyScore}/5
        </Text>
        <View style={styles.dotsRow} accessible={false}>
          {[1, 2, 3, 4, 5].map((score) => (
            <View
              key={score}
              style={[
                styles.dot,
                {
                  backgroundColor:
                    score <= item.difficultyScore ? colors.primary : colors.border,
                },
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
    borderWidth: 1,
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
  },
  pronunciation: {
    ...TYPOGRAPHY.caption,
    marginTop: 2,
  },
  posBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADII.sm,
  },
  posText: {
    ...TYPOGRAPHY.label,
  },
  translation: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
    marginBottom: SPACING.sm,
  },
  exampleBox: {
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  exampleSentence: {
    ...TYPOGRAPHY.body,
  },
  exampleTranslation: {
    ...TYPOGRAPHY.caption,
    marginTop: 2,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  difficultyLabel: {
    ...TYPOGRAPHY.caption,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: RADII.pill,
  },
});
