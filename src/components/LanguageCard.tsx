import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MIN_TOUCH_TARGET, RADII, SPACING, TYPOGRAPHY } from '../constants';
import type { Language } from '../models';
import { usePreferences } from './PreferencesProvider';

interface LanguageCardProps {
  readonly language: Language;
  readonly isSelected: boolean;
  readonly disabled?: boolean;
  readonly onPress: (language: Language) => void;
}

export function LanguageCard({
  language,
  isSelected,
  disabled = false,
  onPress,
}: LanguageCardProps) {
  const { colors, scaleFont } = usePreferences();

  return (
    <Pressable
      onPress={() => onPress(language)}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ selected: isSelected, disabled }}
      accessibilityLabel={`${language.name} (${language.nativeName})`}
      accessibilityHint={
        isSelected
          ? 'Currently selected learning language'
          : `Sets ${language.name} as your learning language`
      }
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: isSelected ? colors.primaryLight : colors.surface,
          borderColor: isSelected ? colors.primary : colors.border,
          opacity: disabled ? 0.6 : pressed ? 0.9 : 1,
        },
      ]}
    >
      <View
        style={[styles.flagContainer, { backgroundColor: colors.surfaceAlt }]}
        accessible={false}
      >
        <Text style={styles.flag}>{language.flagEmoji || language.code.toUpperCase()}</Text>
      </View>

      <View style={styles.info}>
        <View style={styles.headerRow}>
          <Text
            style={[
              styles.name,
              {
                color: colors.textPrimary,
                fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize),
              },
            ]}
          >
            {language.name}
          </Text>
          <Text
            style={[
              styles.codeBadge,
              {
                color: colors.primaryDark,
                backgroundColor: colors.surfaceAlt,
                fontSize: scaleFont(TYPOGRAPHY.label.fontSize),
              },
            ]}
          >
            {language.code.toUpperCase()}
          </Text>
        </View>
        <Text
          style={[
            styles.nativeName,
            {
              color: colors.textSecondary,
              fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
            },
          ]}
        >
          {language.nativeName}
        </Text>
        {language.description ? (
          <Text
            style={[
              styles.description,
              {
                color: colors.textMuted,
                fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
              },
            ]}
            numberOfLines={2}
          >
            {language.description}
          </Text>
        ) : null}
      </View>

      <View
        style={[
          styles.radio,
          { borderColor: isSelected ? colors.primary : colors.border },
        ]}
        accessible={false}
      >
        {isSelected ? (
          <View style={[styles.radioDot, { backgroundColor: colors.primary }]} />
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: MIN_TOUCH_TARGET + 20,
    padding: SPACING.lg,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    marginBottom: SPACING.md,
  },
  flagContainer: {
    width: 48,
    height: 48,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  flag: {
    fontSize: 26,
  },
  info: {
    flex: 1,
    marginRight: SPACING.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  name: {
    ...TYPOGRAPHY.subtitle,
  },
  codeBadge: {
    ...TYPOGRAPHY.label,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADII.sm,
    overflow: 'hidden',
  },
  nativeName: {
    ...TYPOGRAPHY.caption,
    marginTop: 2,
  },
  description: {
    ...TYPOGRAPHY.caption,
    marginTop: SPACING.xs,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: RADII.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: RADII.pill,
  },
});
