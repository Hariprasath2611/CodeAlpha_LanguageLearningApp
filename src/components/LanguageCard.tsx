import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../constants';
import type { Language } from '../models';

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
  return (
    <Pressable
      onPress={() => onPress(language)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected, disabled }}
      accessibilityLabel={`Select ${language.name} (${language.nativeName})`}
      style={({ pressed }) => [
        styles.card,
        isSelected && styles.cardSelected,
        pressed && !disabled && styles.cardPressed,
        disabled && styles.cardDisabled,
      ]}
    >
      <View style={styles.flagContainer}>
        <Text style={styles.flag}>{language.flagEmoji || language.code.toUpperCase()}</Text>
      </View>

      <View style={styles.info}>
        <View style={styles.headerRow}>
          <Text style={styles.name}>{language.name}</Text>
          <Text style={styles.codeBadge}>{language.code.toUpperCase()}</Text>
        </View>
        <Text style={styles.nativeName}>{language.nativeName}</Text>
        {language.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {language.description}
          </Text>
        ) : null}
      </View>

      <View style={[styles.radio, isSelected && styles.radioSelected]}>
        {isSelected ? <View style={styles.radioDot} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.lg,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  cardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  cardPressed: {
    opacity: 0.9,
  },
  cardDisabled: {
    opacity: 0.6,
  },
  flagContainer: {
    width: 48,
    height: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceAlt,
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
    gap: SPACING.sm,
  },
  name: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textPrimary,
  },
  codeBadge: {
    ...TYPOGRAPHY.label,
    color: COLORS.primaryDark,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADII.sm,
    overflow: 'hidden',
  },
  nativeName: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  description: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: SPACING.xs,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: RADII.pill,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: COLORS.primary,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.primary,
  },
});
