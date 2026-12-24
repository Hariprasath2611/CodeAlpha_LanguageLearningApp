import React, { type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

import { MIN_TOUCH_TARGET, RADII, SPACING, TYPOGRAPHY } from '../constants';
import { usePreferences } from './PreferencesProvider';

interface SettingsSectionProps {
  readonly title: string;
  readonly description?: string;
  readonly children: ReactNode;
}

export function SettingsSection({ title, description, children }: SettingsSectionProps) {
  const { colors, scaleFont } = usePreferences();

  return (
    <View style={styles.section}>
      <Text
        style={[
          styles.sectionTitle,
          { color: colors.primary, fontSize: scaleFont(TYPOGRAPHY.label.fontSize) },
        ]}
        accessibilityRole="header"
      >
        {title.toUpperCase()}
      </Text>
      {description ? (
        <Text
          style={[
            styles.sectionDescription,
            { color: colors.textSecondary, fontSize: scaleFont(TYPOGRAPHY.caption.fontSize) },
          ]}
        >
          {description}
        </Text>
      ) : null}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

interface SettingsToggleRowProps {
  readonly label: string;
  readonly description?: string;
  readonly value: boolean;
  readonly disabled?: boolean;
  readonly onValueChange: (nextValue: boolean) => void;
  readonly accessibilityHint?: string;
  readonly showDivider?: boolean;
}

export function SettingsToggleRow({
  label,
  description,
  value,
  disabled = false,
  onValueChange,
  accessibilityHint,
  showDivider = false,
}: SettingsToggleRowProps) {
  const { colors, scaleFont } = usePreferences();

  return (
    <View
      style={[
        styles.row,
        showDivider && { borderTopWidth: 1, borderTopColor: colors.border },
      ]}
    >
      <View style={styles.rowText}>
        <Text
          style={[
            styles.rowLabel,
            { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
          ]}
        >
          {label}
        </Text>
        {description ? (
          <Text
            style={[
              styles.rowDescription,
              { color: colors.textSecondary, fontSize: scaleFont(TYPOGRAPHY.caption.fontSize) },
            ]}
          >
            {description}
          </Text>
        ) : null}
      </View>
      <Switch
        value={value}
        disabled={disabled}
        onValueChange={onValueChange}
        accessibilityLabel={label}
        accessibilityHint={accessibilityHint}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor={colors.surface}
      />
    </View>
  );
}

export interface SettingsChoiceOption<T extends string | number> {
  readonly value: T;
  readonly label: string;
}

interface SettingsChoiceRowProps<T extends string | number> {
  readonly label: string;
  readonly description?: string;
  readonly options: readonly SettingsChoiceOption<T>[];
  readonly selectedValue: T;
  readonly disabled?: boolean;
  readonly onSelect: (value: T) => void;
  readonly showDivider?: boolean;
}

export function SettingsChoiceRow<T extends string | number>({
  label,
  description,
  options,
  selectedValue,
  disabled = false,
  onSelect,
  showDivider = false,
}: SettingsChoiceRowProps<T>) {
  const { colors, scaleFont } = usePreferences();

  return (
    <View
      style={[
        styles.choiceBlock,
        showDivider && { borderTopWidth: 1, borderTopColor: colors.border },
      ]}
    >
      <Text
        style={[
          styles.rowLabel,
          { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
        ]}
      >
        {label}
      </Text>
      {description ? (
        <Text
          style={[
            styles.rowDescription,
            { color: colors.textSecondary, fontSize: scaleFont(TYPOGRAPHY.caption.fontSize) },
          ]}
        >
          {description}
        </Text>
      ) : null}

      <View style={styles.chipGroup} accessibilityRole="radiogroup">
        {options.map((option) => {
          const isSelected = option.value === selectedValue;
          return (
            <Pressable
              key={String(option.value)}
              onPress={() => onSelect(option.value)}
              disabled={disabled}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected, disabled }}
              accessibilityLabel={`${label}: ${option.label}`}
              style={[
                styles.choiceChip,
                {
                  backgroundColor: isSelected ? colors.primary : colors.surfaceAlt,
                  borderColor: isSelected ? colors.primary : colors.border,
                  opacity: disabled ? 0.6 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.choiceChipText,
                  {
                    color: isSelected ? colors.textOnPrimary : colors.textPrimary,
                    fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
                  },
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

interface SettingsInfoRowProps {
  readonly label: string;
  readonly value: string;
  readonly onPress?: () => void;
  readonly accessibilityHint?: string;
  readonly showDivider?: boolean;
}

export function SettingsInfoRow({
  label,
  value,
  onPress,
  accessibilityHint,
  showDivider = false,
}: SettingsInfoRowProps) {
  const { colors, scaleFont } = usePreferences();

  const inner = (
    <View
      style={[
        styles.infoRow,
        showDivider && { borderTopWidth: 1, borderTopColor: colors.border },
      ]}
    >
      <Text
        style={[
          styles.rowLabel,
          { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          styles.infoValue,
          {
            color: onPress ? colors.primary : colors.textSecondary,
            fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
          },
        ]}
      >
        {value}
      </Text>
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        accessibilityHint={accessibilityHint}
      >
        {inner}
      </Pressable>
    );
  }

  return inner;
}

const styles = StyleSheet.create({
  section: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    ...TYPOGRAPHY.label,
    letterSpacing: 0.8,
    marginBottom: SPACING.xs,
    paddingHorizontal: SPACING.xs,
  },
  sectionDescription: {
    ...TYPOGRAPHY.caption,
    marginBottom: SPACING.sm,
    paddingHorizontal: SPACING.xs,
  },
  card: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    minHeight: MIN_TOUCH_TARGET + 8,
    gap: SPACING.md,
  },
  rowText: {
    flex: 1,
  },
  rowLabel: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
  },
  rowDescription: {
    ...TYPOGRAPHY.caption,
    marginTop: 2,
  },
  choiceBlock: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  chipGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  choiceChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADII.pill,
    borderWidth: 1,
    minHeight: MIN_TOUCH_TARGET,
    minWidth: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceChipText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    minHeight: MIN_TOUCH_TARGET + 4,
    gap: SPACING.md,
  },
  infoValue: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
});
