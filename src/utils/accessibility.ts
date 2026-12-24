import { TEXT_SCALE_MULTIPLIERS } from '../constants';
import type { TextScalePreference, ThemePreference } from '../models';

export function resolveColorScheme(
  themePreference: ThemePreference,
  systemScheme: 'light' | 'dark' | null | undefined,
): 'light' | 'dark' {
  if (themePreference === 'dark') {
    return 'dark';
  }
  if (themePreference === 'light') {
    return 'light';
  }
  return systemScheme === 'dark' ? 'dark' : 'light';
}

export function getStatusBarStyleForScheme(scheme: 'light' | 'dark'): 'light' | 'dark' {
  return scheme === 'dark' ? 'light' : 'dark';
}

export function getScaledFontSize(
  baseFontSize: number,
  preference: TextScalePreference,
): number {
  const multiplier = TEXT_SCALE_MULTIPLIERS[preference] ?? 1;
  return Math.round(baseFontSize * multiplier * 10) / 10;
}

export function buildProgressAccessibilityLabel(
  completed: number,
  total: number,
  itemLabel = 'items',
): string {
  if (total <= 0) {
    return `0 of 0 ${itemLabel} completed`;
  }
  const percent = Math.round((completed / total) * 100);
  return `${completed} of ${total} ${itemLabel} completed, ${percent} percent`;
}
