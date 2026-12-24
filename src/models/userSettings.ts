import type { IsoDateString, Nullable } from '../types';
import type { DifficultyLevel } from './language';

export type ThemePreference = 'system' | 'light' | 'dark';

export type TextScalePreference = 'small' | 'normal' | 'large';

export interface UserSettings {
  readonly id: number;
  readonly selectedLanguageId: Nullable<string>;
  readonly dailyGoalMinutes: number;
  readonly preferredDifficulty: DifficultyLevel;
  readonly reminderEnabled: boolean;
  readonly notificationsEnabled: boolean;
  readonly soundEffectsEnabled: boolean;
  readonly themePreference: ThemePreference;
  readonly textScalePreference: TextScalePreference;
  readonly updatedAt: IsoDateString;
}

export interface UpdateUserSettingsInput {
  readonly selectedLanguageId?: Nullable<string>;
  readonly dailyGoalMinutes?: number;
  readonly preferredDifficulty?: DifficultyLevel;
  readonly reminderEnabled?: boolean;
  readonly notificationsEnabled?: boolean;
  readonly soundEffectsEnabled?: boolean;
  readonly themePreference?: ThemePreference;
  readonly textScalePreference?: TextScalePreference;
}
