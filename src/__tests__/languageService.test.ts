import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

import { initializeDatabase, type DatabaseClient } from '../database';
import {
  SqliteLanguageRepository,
  SqliteUserSettingsRepository,
  type CourseRepository,
} from '../repositories';
import {
  DefaultCourseService,
  DefaultLearningProgressService,
  DefaultLessonService,
  DefaultVocabularyService,
  LanguageService,
} from '../services';
import { InvalidLanguageError, NotImplementedError } from '../utils';
import { createNodeSqliteClient } from './helpers/nodeSqliteAdapter';

describe('LanguageService and foundation services', () => {
  let db: DatabaseClient;
  let languageRepo: SqliteLanguageRepository;
  let settingsRepo: SqliteUserSettingsRepository;
  let languageService: LanguageService;

  beforeEach(async () => {
    db = createNodeSqliteClient(':memory:');
    await initializeDatabase({ client: db });
    languageRepo = new SqliteLanguageRepository(db);
    settingsRepo = new SqliteUserSettingsRepository(db);
    languageService = new LanguageService(languageRepo, settingsRepo);
  });

  afterEach(async () => {
    await db.closeAsync();
  });

  it('lists active languages and optionally includes inactive languages', async () => {
    await languageService.createLanguage({
      code: 'la',
      name: 'Latin',
      nativeName: 'Latina',
      isActive: false,
      sortOrder: 99,
    });

    const activeOnly = await languageService.listLanguages();
    const all = await languageService.listLanguages({ includeInactive: true });

    expect(activeOnly.some((lang) => lang.code === 'la')).toBe(false);
    expect(all.some((lang) => lang.code === 'la')).toBe(true);
    expect(all.length).toBe(activeOnly.length + 1);
  });

  it('identifies languages by id or case-insensitive code', async () => {
    const byId = await languageService.identifyLanguage('lang-es');
    const byUpperCode = await languageService.identifyLanguage('  JA ');
    const missing = await languageService.identifyLanguage('zz');
    const empty = await languageService.identifyLanguage('   ');

    expect(byId?.code).toBe('es');
    expect(byUpperCode?.id).toBe('lang-ja');
    expect(missing).toBeNull();
    expect(empty).toBeNull();
  });

  it('persists selected language across a simulated app restart using a file-backed DB', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lang-app-test-'));
    const dbPath = path.join(tempDir, 'restart-test.db');

    try {
      // Session 1: initialize DB and select French.
      const session1Db = createNodeSqliteClient(dbPath);
      await initializeDatabase({ client: session1Db });
      const session1Service = new LanguageService(
        new SqliteLanguageRepository(session1Db),
        new SqliteUserSettingsRepository(session1Db),
      );
      const selected = await session1Service.selectLanguageByCode('FR');
      expect(selected.id).toBe('lang-fr');
      await session1Db.closeAsync();

      // Session 2: reopen DB file and verify persisted selection is restored.
      const session2Db = createNodeSqliteClient(dbPath);
      await initializeDatabase({ client: session2Db });
      const session2Service = new LanguageService(
        new SqliteLanguageRepository(session2Db),
        new SqliteUserSettingsRepository(session2Db),
      );
      const resolution = await session2Service.resolveSelectedLanguage();
      expect(resolution.language?.id).toBe('lang-fr');
      expect(resolution.language?.name).toBe('French');
      expect(resolution.wasInvalidSelectionCleared).toBe(false);
      await session2Db.closeAsync();
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('rejects selecting missing or inactive languages', async () => {
    await expect(languageService.selectLanguage('lang-missing')).rejects.toBeInstanceOf(
      InvalidLanguageError,
    );
    await expect(languageService.selectLanguageByCode('zz')).rejects.toBeInstanceOf(
      InvalidLanguageError,
    );

    const inactive = await languageService.createLanguage({
      code: 'el',
      name: 'Greek',
      nativeName: 'Ελληνικά',
      isActive: false,
    });

    await expect(languageService.selectLanguage(inactive.id)).rejects.toBeInstanceOf(
      InvalidLanguageError,
    );
  });

  it('clears stale persisted selection when language becomes missing or inactive', async () => {
    // Case 1: persisted language is deactivated directly in the repository.
    await languageService.selectLanguage('lang-de');
    await languageRepo.update('lang-de', { isActive: false });

    const inactiveResolution = await languageService.resolveSelectedLanguage();
    expect(inactiveResolution).toEqual({
      language: null,
      wasInvalidSelectionCleared: true,
      reason: 'inactive',
    });
    expect(await settingsRepo.getSelectedLanguageId()).toBeNull();

    // Case 2: persisted language is pointing to a missing record (simulate FK disabled legacy row).
    await db.execAsync('PRAGMA foreign_keys = OFF;');
    await db.runAsync(
      'UPDATE user_settings SET selected_language_id = ? WHERE id = 1;',
      'lang-ghost',
    );
    await db.execAsync('PRAGMA foreign_keys = ON;');

    const missingResolution = await languageService.resolveSelectedLanguage();
    expect(missingResolution).toEqual({
      language: null,
      wasInvalidSelectionCleared: true,
      reason: 'missing',
    });
    expect(await settingsRepo.getSelectedLanguageId()).toBeNull();
  });

  it('clears selected language automatically when deactivated via service', async () => {
    await languageService.selectLanguage('lang-hi');
    await languageService.updateLanguage('lang-hi', { isActive: false });

    expect(await languageService.getSelectedLanguage()).toBeNull();
  });

  it('provides reusable foundation service classes for upcoming modules', async () => {
    const courseService = new DefaultCourseService();
    const lessonService = new DefaultLessonService();
    const vocabService = new DefaultVocabularyService();
    const progressService = new DefaultLearningProgressService();

    await expect(courseService.listCoursesForLanguage('lang-es')).rejects.toBeInstanceOf(
      NotImplementedError,
    );
    await expect(lessonService.listLessonsForCourse('course-1')).rejects.toBeInstanceOf(
      NotImplementedError,
    );
    await expect(vocabService.listVocabularyForLanguage('lang-es')).rejects.toBeInstanceOf(
      NotImplementedError,
    );
    await expect(progressService.getLanguageSummary('lang-es')).rejects.toBeInstanceOf(
      NotImplementedError,
    );

    // Delegates cleanly when a repository implementation is supplied.
    const mockRepo: CourseRepository = {
      createCourse: jest.fn(),
      getCourseById: jest.fn().mockResolvedValue(null),
      getCoursesByLanguage: jest.fn().mockResolvedValue([]),
      getAllCourses: jest.fn().mockResolvedValue([]),
      updateCourse: jest.fn(),
      deleteCourse: jest.fn().mockResolvedValue(true),
      getCoursesByLevel: jest.fn().mockResolvedValue([]),
      getActiveCourses: jest.fn().mockResolvedValue([]),
      searchCourses: jest.fn().mockResolvedValue([]),
      courseExists: jest.fn().mockResolvedValue(false),
    };
    const wiredCourseService = new DefaultCourseService(mockRepo);
    expect(await wiredCourseService.listCoursesForLanguage('lang-es')).toEqual([]);
    expect(mockRepo.getCoursesByLanguage).toHaveBeenCalledWith('lang-es');
  });
});
