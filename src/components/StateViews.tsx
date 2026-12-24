import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { MIN_TOUCH_TARGET, RADII, SPACING, TYPOGRAPHY } from '../constants';
import { usePreferences } from './PreferencesProvider';

interface LoadingViewProps {
  message?: string;
}

export function LoadingView({ message = 'Loading...' }: LoadingViewProps) {
  const { colors, scaleFont } = usePreferences();

  return (
    <View
      style={[styles.container, { backgroundColor: colors.background }]}
      accessibilityRole="progressbar"
      accessibilityLabel={message}
      accessibilityLiveRegion="polite"
    >
      <ActivityIndicator size="large" color={colors.primary} />
      <Text
        style={[
          styles.message,
          { color: colors.textSecondary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
        ]}
      >
        {message}
      </Text>
    </View>
  );
}

interface EmptyStateViewProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyStateView({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateViewProps) {
  const { colors, scaleFont } = usePreferences();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text
        style={[
          styles.title,
          { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize) },
        ]}
        accessibilityRole="header"
      >
        {title}
      </Text>
      <Text
        style={[
          styles.description,
          { color: colors.textSecondary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
        ]}
      >
        {description}
      </Text>
      {actionLabel && onAction ? (
        <Pressable
          style={[styles.button, { backgroundColor: colors.primary }]}
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
        >
          <Text
            style={[
              styles.buttonText,
              {
                color: colors.textOnPrimary,
                fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize),
              },
            ]}
          >
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

interface ErrorStateViewProps {
  title?: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
}

export function ErrorStateView({
  title = 'Something went wrong',
  message,
  retryLabel = 'Try Again',
  onRetry,
}: ErrorStateViewProps) {
  const { colors, scaleFont } = usePreferences();

  return (
    <View
      style={[styles.container, { backgroundColor: colors.background }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
    >
      <View style={[styles.errorBadge, { backgroundColor: colors.errorLight }]}>
        <Text
          style={[styles.errorBadgeText, { color: colors.error }]}
          accessible={false}
        >
          !
        </Text>
      </View>
      <Text
        style={[
          styles.title,
          { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize) },
        ]}
        accessibilityRole="header"
      >
        {title}
      </Text>
      <Text
        style={[
          styles.description,
          { color: colors.textSecondary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
        ]}
      >
        {message}
      </Text>
      {onRetry ? (
        <Pressable
          style={[styles.button, { backgroundColor: colors.primary }]}
          onPress={onRetry}
          accessibilityRole="button"
          accessibilityLabel={retryLabel}
          accessibilityHint="Retries the failed operation"
        >
          <Text
            style={[
              styles.buttonText,
              {
                color: colors.textOnPrimary,
                fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize),
              },
            ]}
          >
            {retryLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  message: {
    marginTop: SPACING.md,
    ...TYPOGRAPHY.body,
    textAlign: 'center',
  },
  title: {
    ...TYPOGRAPHY.subtitle,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  description: {
    ...TYPOGRAPHY.body,
    textAlign: 'center',
    maxWidth: 320,
  },
  errorBadge: {
    width: 44,
    height: 44,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  errorBadgeText: {
    fontSize: 22,
    fontWeight: '700',
  },
  button: {
    marginTop: SPACING.lg,
    minHeight: MIN_TOUCH_TARGET + 4,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    ...TYPOGRAPHY.subtitle,
  },
});
