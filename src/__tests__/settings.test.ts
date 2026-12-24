import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

import { DEFAULT_USER_SETTINGS } from '../constants';
import { initializeDatabase, type DatabaseClient } from '../database';
import { SqliteUserSettingsRepository } from '../repositories';
import { DefaultSettingsService } from '../services';
import { DatabaseError, NotImplementedError, ValidationError } from '../utils';
import { createNodeSqliteClient } from './helpers/nodeSqliteAdapter';

describe('Persistent user settings and DefaultSettingsService', () => {
  let db: DatabaseClient;
  let settingsRepo: SqliteUserSettingsRepository;
  let settingsService: DefaultSettingsService;

  beforeEach(async () => {
    db = createNodeSqliteClient(':memory:');
    await initializeDatabase({ client: db });
    settingsRepo = new SqliteUserSettingsRepository(db);
    settingsService = new DefaultSettingsService(settingsRepo);
  });

  afterEach(async () => {
    await db.closeAsync();
  });

  it('returns safe default preferences for first-time users', async () => {
    const settings = await settingsService.getSettings();

    expect(settings.id).toBe(1);
    expect(settings.selectedLanguageId).toBeNull();
    expect(settings.dailyGoalMinutes).toBe(DEFAULT_USER_SETTINGS.dailyGoalMinutes);
    expect(settings.preferredDifficulty).toBe('beginner');
    expect(settings.reminderEnabled).toBe(false);
    expect(settings.notificationsEnabled).toBe(true);
    expect(settings.soundEffectsEnabled).toBe(true);
    expect(settings.themePreference).toBe('system');
    expect(settings.textScalePreference).toBe('normal');
  });

  it('updates every learning, application, and accessibility preference cleanly', async () => {
    await settingsService.setDailyGoal(30);
    await settingsService.setPreferredDifficulty('intermediate');
    await settingsService.setReminderEnabled(true);
    await settingsService.setNotificationsEnabled(false);
    await settingsService.setSoundEffectsEnabled(false);
    await settingsService.setThemePreference('dark');
    const latest = await settingsService.setTextScalePreference('large');

    expect(latest.dailyGoalMinutes).toBe(30);
    expect(latest.preferredDifficulty).toBe('intermediate');
    expect(latest.reminderEnabled).toBe(true);
    expect(latest.notificationsEnabled).toBe(false);
    expect(latest.soundEffectsEnabled).toBe(false);
    expect(latest.themePreference).toBe('dark');
    expect(latest.textScalePreference).toBe('large');
  });

  it('validates invalid preference values strictly', async () => {
    await expect(settingsService.setDailyGoal(0)).rejects.toBeInstanceOf(ValidationError);
    await expect(settingsService.setDailyGoal(600)).rejects.toBeInstanceOf(ValidationError);
    await expect(
      settingsService.setPreferredDifficulty('expert' as 'beginner'),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      settingsService.setThemePreference('solarized' as 'dark'),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      settingsService.setTextScalePreference('giant' as 'large'),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('resets preferences to defaults while optionally preserving selected language', async () => {
    await settingsRepo.setSelectedLanguageId('lang-es');
    await settingsService.updateSettings({
      dailyGoalMinutes: 60,
      preferredDifficulty: 'advanced',
      reminderEnabled: true,
      notificationsEnabled: false,
      soundEffectsEnabled: false,
      themePreference: 'dark',
      textScalePreference: 'large',
    });

    const resetKeepLang = await settingsService.resetPreferences({
      preserveSelectedLanguage: true,
    });
    expect(resetKeepLang.selectedLanguageId).toBe('lang-es');
    expect(resetKeepLang.dailyGoalMinutes).toBe(15);
    expect(resetKeepLang.preferredDifficulty).toBe('beginner');
    expect(resetKeepLang.reminderEnabled).toBe(false);
    expect(resetKeepLang.notificationsEnabled).toBe(true);
    expect(resetKeepLang.soundEffectsEnabled).toBe(true);
    expect(resetKeepLang.themePreference).toBe('system');
    expect(resetKeepLang.textScalePreference).toBe('normal');

    const resetAll = await settingsService.resetPreferences({
      preserveSelectedLanguage: false,
    });
    expect(resetAll.selectedLanguageId).toBeNull();
  });

  it('restores preferences accurately after simulated application restart', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'settings-restart-test-'));
    const dbPath = path.join(tempDir, 'settings.db');

    try {
      const db1 = createNodeSqliteClient(dbPath);
      await initializeDatabase({ client: db1 });
      const service1 = new DefaultSettingsService(new SqliteUserSettingsRepository(db1));
      await service1.updateSettings({
        selectedLanguageId: 'lang-ja',
        dailyGoalMinutes: 45,
        preferredDifficulty: 'intermediate',
        reminderEnabled: true,
        notificationsEnabled: true,
        soundEffectsEnabled: false,
        themePreference: 'dark',
        textScalePreference: 'large',
      });
      await db1.closeAsync();

      const db2 = createNodeSqliteClient(dbPath);
      await initializeDatabase({ client: db2 });
      const service2 = new DefaultSettingsService(new SqliteUserSettingsRepository(db2));
      const restored = await service2.getSettings();

      expect(restored.selectedLanguageId).toBe('lang-ja');
      expect(restored.dailyGoalMinutes).toBe(45);
      expect(restored.preferredDifficulty).toBe('intermediate');
      expect(restored.reminderEnabled).toBe(true);
      expect(restored.soundEffectsEnabled).toBe(false);
      expect(restored.themePreference).toBe('dark');
      expect(restored.textScalePreference).toBe('large');
      await db2.closeAsync();
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('wraps storage errors in DatabaseError and guards unwired service', async () => {
    const closedDb = createNodeSqliteClient(':memory:');
    await initializeDatabase({ client: closedDb });
    const failingService = new DefaultSettingsService(new SqliteUserSettingsRepository(closedDb));
    await closedDb.closeAsync();

    await expect(failingService.getSettings()).rejects.toBeInstanceOf(DatabaseError);

    const unwired = new DefaultSettingsService();
    await expect(unwired.getSettings()).rejects.toBeInstanceOf(NotImplementedError);
  });
});
