import type { IsoDateString, Nullable } from '../types';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface UserSettings {
  readonly id: number;
  readonly selectedLanguageId: Nullable<string>;
  readonly dailyGoalMinutes: number;
  readonly notificationsEnabled: boolean;
  readonly soundEffectsEnabled: boolean;
  readonly themePreference: ThemePreference;
  readonly updatedAt: IsoDateString;
}

export interface UpdateUserSettingsInput {
  readonly selectedLanguageId?: Nullable<string>;
  readonly dailyGoalMinutes?: number;
  readonly notificationsEnabled?: boolean;
  readonly soundEffectsEnabled?: boolean;
  readonly themePreference?: ThemePreference;
}
