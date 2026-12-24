import { initializeDatabase, type DatabaseClient } from '../database';
import {
  SqliteLanguageRepository,
  SqliteUserSettingsRepository,
} from '../repositories';
import {
  ConflictError,
  DatabaseError,
  NotFoundError,
  ValidationError,
} from '../utils';
import { createNodeSqliteClient } from './helpers/nodeSqliteAdapter';

describe('SqliteLanguageRepository and SqliteUserSettingsRepository', () => {
  let db: DatabaseClient;
  let languageRepo: SqliteLanguageRepository;
  let settingsRepo: SqliteUserSettingsRepository;

  beforeEach(async () => {
    db = createNodeSqliteClient(':memory:');
    await initializeDatabase({ client: db, skipSeed: true });
    languageRepo = new SqliteLanguageRepository(db);
    settingsRepo = new SqliteUserSettingsRepository(db);
  });

  afterEach(async () => {
    await db.closeAsync();
  });

  it('supports full CRUD lifecycle for languages', async () => {
    const created = await languageRepo.create({
      code: '  PT-BR ',
      name: 'Portuguese (Brazil)',
      nativeName: 'Português',
      flagEmoji: '🇧🇷',
      direction: 'ltr',
      description: 'Everyday Brazilian Portuguese.',
      isActive: true,
      sortOrder: 3,
    });

    expect(created.id).toBe('lang-pt-br');
    expect(created.code).toBe('pt-br');
    expect(created.isActive).toBe(true);
    expect(await languageRepo.exists(created.id)).toBe(true);

    const fetchedById = await languageRepo.getById(created.id);
    const fetchedByCode = await languageRepo.getByCode('PT-BR');
    expect(fetchedById).toEqual(created);
    expect(fetchedByCode).toEqual(created);

    const updated = await languageRepo.update(created.id, {
      name: 'Brazilian Portuguese',
      isActive: false,
      sortOrder: 10,
    });
    expect(updated.name).toBe('Brazilian Portuguese');
    expect(updated.isActive).toBe(false);
    expect(updated.sortOrder).toBe(10);

    expect(await languageRepo.getActive()).toHaveLength(0);
    expect(await languageRepo.getAll()).toHaveLength(1);

    const deleted = await languageRepo.delete(created.id);
    expect(deleted).toBe(true);
    expect(await languageRepo.delete(created.id)).toBe(false);
    expect(await languageRepo.getById(created.id)).toBeNull();
  });

  it('upserts existing languages by code without duplicating rows', async () => {
    const first = await languageRepo.upsert({
      code: 'es',
      name: 'Spanish',
      nativeName: 'Español',
    });
    const second = await languageRepo.upsert({
      code: 'ES',
      name: 'Spanish (Updated)',
      nativeName: 'Español',
      sortOrder: 2,
    });

    expect(second.id).toBe(first.id);
    expect(second.name).toBe('Spanish (Updated)');
    expect(await languageRepo.getAll()).toHaveLength(1);
  });

  it('rejects duplicate language codes with ConflictError', async () => {
    await languageRepo.create({
      code: 'fr',
      name: 'French',
      nativeName: 'Français',
    });

    await expect(
      languageRepo.create({
        id: 'lang-fr-dup',
        code: 'FR',
        name: 'French Duplicate',
        nativeName: 'Français',
      }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('throws NotFoundError when updating a missing language', async () => {
    await expect(
      languageRepo.update('lang-missing', { name: 'Nope' }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('validates language inputs strictly', async () => {
    await expect(
      languageRepo.create({
        code: 'INVALID CODE!',
        name: 'Bad',
        nativeName: 'Bad',
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      languageRepo.create({
        code: 'de',
        name: '   ',
        nativeName: 'Deutsch',
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      languageRepo.create({
        code: 'de',
        name: 'German',
        nativeName: 'Deutsch',
        sortOrder: -1,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('safely handles SQL injection payloads using parameterized queries', async () => {
    const payload = "Spanish'); DROP TABLE languages; --";
    const created = await languageRepo.create({
      code: 'es',
      name: payload,
      nativeName: 'Español',
    });

    expect(created.name).toBe(payload);
    expect(await languageRepo.getAll()).toHaveLength(1);
    expect(await languageRepo.getByCode("es' OR '1'='1")).toBeNull();
  });

  it('persists and updates user settings while enforcing foreign key constraints', async () => {
    const initial = await settingsRepo.ensureSettings();
    expect(initial.selectedLanguageId).toBeNull();
    expect(initial.dailyGoalMinutes).toBe(15);

    const german = await languageRepo.create({
      code: 'de',
      name: 'German',
      nativeName: 'Deutsch',
    });

    const selected = await settingsRepo.setSelectedLanguageId(german.id);
    expect(selected.selectedLanguageId).toBe(german.id);

    const updated = await settingsRepo.updateSettings({
      dailyGoalMinutes: 30,
      notificationsEnabled: false,
      themePreference: 'dark',
    });
    expect(updated.dailyGoalMinutes).toBe(30);
    expect(updated.notificationsEnabled).toBe(false);
    expect(updated.themePreference).toBe('dark');
    expect(updated.selectedLanguageId).toBe(german.id);

    await expect(
      settingsRepo.setSelectedLanguageId('lang-nonexistent'),
    ).rejects.toMatchObject({
      code: 'FOREIGN_KEY_ERROR',
    });
    await expect(
      settingsRepo.setSelectedLanguageId('lang-nonexistent'),
    ).rejects.toBeInstanceOf(DatabaseError);

    await expect(
      settingsRepo.updateSettings({ dailyGoalMinutes: 0 }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      settingsRepo.updateSettings({ dailyGoalMinutes: 999 }),
    ).rejects.toBeInstanceOf(ValidationError);
  });
});
