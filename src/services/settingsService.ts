import type {
  DifficultyLevel,
  TextScalePreference,
  ThemePreference,
  UpdateUserSettingsInput,
  UserSettings,
} from '../models';
import type { UserSettingsRepository } from '../repositories';
import { NotImplementedError, logger } from '../utils';
import type { SettingsService } from './contracts';

/**
 * Service coordinating persistent user learning, app, and accessibility preferences.
 */
export class DefaultSettingsService implements SettingsService {
  constructor(private readonly repository?: UserSettingsRepository) {}

  private requireRepository(): UserSettingsRepository {
    if (!this.repository) {
      throw new NotImplementedError('UserSettingsRepository');
    }
    return this.repository;
  }

  async getSettings(): Promise<UserSettings> {
    return this.requireRepository().getSettings();
  }

  async updateSettings(input: UpdateUserSettingsInput): Promise<UserSettings> {
    const updated = await this.requireRepository().updateSettings(input);
    logger.info('User settings updated', {
      theme: updated.themePreference,
      textScale: updated.textScalePreference,
      dailyGoalMinutes: updated.dailyGoalMinutes,
    });
    return updated;
  }

  async setDailyGoal(minutes: number): Promise<UserSettings> {
    return this.updateSettings({ dailyGoalMinutes: minutes });
  }

  async setPreferredDifficulty(level: DifficultyLevel): Promise<UserSettings> {
    return this.updateSettings({ preferredDifficulty: level });
  }

  async setReminderEnabled(enabled: boolean): Promise<UserSettings> {
    return this.updateSettings({ reminderEnabled: Boolean(enabled) });
  }

  async setNotificationsEnabled(enabled: boolean): Promise<UserSettings> {
    return this.updateSettings({ notificationsEnabled: Boolean(enabled) });
  }

  async setSoundEffectsEnabled(enabled: boolean): Promise<UserSettings> {
    return this.updateSettings({ soundEffectsEnabled: Boolean(enabled) });
  }

  async setThemePreference(theme: ThemePreference): Promise<UserSettings> {
    return this.updateSettings({ themePreference: theme });
  }

  async setTextScalePreference(scale: TextScalePreference): Promise<UserSettings> {
    return this.updateSettings({ textScalePreference: scale });
  }

  async resetPreferences(
    options: { preserveSelectedLanguage?: boolean } = {},
  ): Promise<UserSettings> {
    const reset = await this.requireRepository().resetSettings(options);
    logger.info('User settings reset to defaults', {
      preservedLanguage: options.preserveSelectedLanguage ?? true,
    });
    return reset;
  }
}
