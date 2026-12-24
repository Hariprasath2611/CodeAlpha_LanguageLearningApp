import React, { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';

import {
  DEFAULT_USER_SETTINGS,
  TEXT_SCALE_MULTIPLIERS,
  getThemeColors,
  type AppColors,
} from '../constants';
import { useUserSettings, type UserSettingsState } from '../hooks';
import type { TextScalePreference, ThemePreference } from '../models';
import type { SettingsService } from '../services';
import { resolveColorScheme } from '../utils';

export interface PreferencesContextValue extends UserSettingsState {
  readonly resolvedScheme: 'light' | 'dark';
  readonly colors: AppColors;
  readonly themePreference: ThemePreference;
  readonly textScalePreference: TextScalePreference;
  readonly textScale: number;
  readonly reduceMotionEnabled: boolean;
  readonly scaleFont: (baseSize: number) => number;
}

const DEFAULT_CONTEXT_VALUE: PreferencesContextValue = {
  settings: null,
  isLoading: false,
  hasLoaded: true,
  isSaving: false,
  error: null,
  feedback: null,
  updateSettings: async () => null,
  resetPreferences: async () => null,
  clearFeedback: () => undefined,
  refresh: async () => undefined,
  resolvedScheme: 'light',
  colors: getThemeColors('light'),
  themePreference: DEFAULT_USER_SETTINGS.themePreference,
  textScalePreference: DEFAULT_USER_SETTINGS.textScalePreference,
  textScale: 1,
  reduceMotionEnabled: false,
  scaleFont: (baseSize: number) => baseSize,
};

const PreferencesContext = createContext<PreferencesContextValue>(DEFAULT_CONTEXT_VALUE);

interface PreferencesProviderProps {
  readonly settingsService: SettingsService;
  readonly children: ReactNode;
}

export function PreferencesProvider({
  settingsService,
  children,
}: PreferencesProviderProps) {
  const userSettingsState = useUserSettings(settingsService);
  const systemScheme = useColorScheme();
  const [reduceMotionEnabled, setReduceMotionEnabled] = useState(false);

  useEffect(() => {
    let active = true;

    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) {
          setReduceMotionEnabled(enabled);
        }
      })
      .catch(() => {
        // Ignore platform implementations that do not expose reduce-motion query.
      });

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        setReduceMotionEnabled(enabled);
      },
    );

    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  const themePreference: ThemePreference =
    userSettingsState.settings?.themePreference ?? DEFAULT_USER_SETTINGS.themePreference;
  const textScalePreference: TextScalePreference =
    userSettingsState.settings?.textScalePreference ??
    DEFAULT_USER_SETTINGS.textScalePreference;

  const value = useMemo<PreferencesContextValue>(() => {
    const resolvedScheme = resolveColorScheme(themePreference, systemScheme);
    const colors = getThemeColors(resolvedScheme);
    const textScale = TEXT_SCALE_MULTIPLIERS[textScalePreference] ?? 1;

    return {
      ...userSettingsState,
      resolvedScheme,
      colors,
      themePreference,
      textScalePreference,
      textScale,
      reduceMotionEnabled,
      scaleFont: (baseSize: number) => Math.round(baseSize * textScale * 10) / 10,
    };
  }, [
    userSettingsState,
    themePreference,
    textScalePreference,
    systemScheme,
    reduceMotionEnabled,
  ]);

  return (
    <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  return useContext(PreferencesContext);
}
