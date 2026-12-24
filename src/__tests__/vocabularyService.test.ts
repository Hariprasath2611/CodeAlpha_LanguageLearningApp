import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

import { DEFAULT_LANGUAGES, DEVELOPMENT_SAMPLE_VOCABULARY } from '../constants';
import { initializeDatabase, type DatabaseClient } from '../database';
import {
  SqliteLanguageRepository,
  SqliteLessonRepository,
  SqliteVocabularyRepository,
} from '../repositories';
import { DefaultVocabularyService } from '../services';
import {
  InvalidLanguageError,
  NotFoundError,
  NotImplementedError,
  ValidationError,
} from '../utils';
import { createNodeSqliteClient } from './helpers/nodeSqliteAdapter';

describe('DefaultVocabularyService and sample vocabulary data', () => {
  let db: DatabaseClient;
  let vocabularyService: DefaultVocabularyService;

  beforeEach(async () => {
    db = createNodeSqliteClient(':memory:');
    await initializeDatabase({ client: db });
    vocabularyService = new DefaultVocabularyService(
      new SqliteVocabularyRepository(db),
      new SqliteLanguageRepository(db),
      new SqliteLessonRepository(db),
    );
  });

  afterEach(async () => {
    await db.closeAsync();
  });

  it('seeds realistic sample vocabulary across all 6 starter languages', async () => {
    const all = await vocabularyService.listAllVocabulary();
    expect(all).toHaveLength(DEVELOPMENT_SAMPLE_VOCABULARY.length);

    for (const language of DEFAULT_LANGUAGES) {
      const items = await vocabularyService.listVocabularyForLanguage(language.id);
      expect(items.length).toBeGreaterThanOrEqual(5);
    }
  });

  it('supports opting out of development sample vocabulary cleanly', async () => {
    const prodDb = createNodeSqliteClient(':memory:');
    try {
      await initializeDatabase({ client: prodDb, includeSampleData: false });
      const prodService = new DefaultVocabularyService(
        new SqliteVocabularyRepository(prodDb),
        new SqliteLanguageRepository(prodDb),
        new SqliteLessonRepository(prodDb),
      );
      expect(await prodService.listAllVocabulary()).toEqual([]);
    } finally {
      await prodDb.closeAsync();
    }
  });

  it('creates, updates, searches, counts, and deletes vocabulary via service', async () => {
    const created = await vocabularyService.createVocabulary({
      id: 'vocab-es-cafe',
      languageId: 'lang-es',
      lessonId: 'lesson-es-travel-1-cafe',
      term: 'Café',
      translation: 'Coffee',
      pronunciation: 'kah-FEH',
      partOfSpeech: 'noun',
      exampleSentence: 'Un café, por favor.',
      exampleTranslation: 'A coffee, please.',
      difficultyScore: 1,
    });

    expect(await vocabularyService.vocabularyExists(created.id)).toBe(true);
    expect(await vocabularyService.getVocabularyById(created.id)).toEqual(created);

    const updated = await vocabularyService.updateVocabulary(created.id, {
      translation: 'Coffee / Café',
      difficultyScore: 2,
    });
    expect(updated.translation).toBe('Coffee / Café');
    expect(updated.difficultyScore).toBe(2);

    const searched = await vocabularyService.searchVocabulary('coffee', {
      languageId: 'lang-es',
    });
    expect(searched.map((v) => v.id)).toEqual([created.id]);

    const discovered = await vocabularyService.discoverVocabulary({
      languageId: 'lang-es',
      lessonId: 'lesson-es-travel-1-cafe',
      partOfSpeech: 'noun',
    });
    expect(discovered.some((v) => v.id === created.id)).toBe(true);

    expect(await vocabularyService.deleteVocabulary(created.id)).toBe(true);
    expect(await vocabularyService.getVocabularyById(created.id)).toBeNull();
  });

  it('validates language/lesson relationships and handles empty/missing entries', async () => {
    await expect(
      vocabularyService.createVocabulary({
        languageId: 'lang-missing',
        term: 'Bad',
        translation: 'Bad',
      }),
    ).rejects.toBeInstanceOf(InvalidLanguageError);

    await expect(
      vocabularyService.createVocabulary({
        languageId: 'lang-es',
        lessonId: 'lesson-missing',
        term: 'Bad',
        translation: 'Bad',
      }),
    ).rejects.toBeInstanceOf(NotFoundError);

    await expect(
      vocabularyService.createVocabulary({
        languageId: 'lang-es',
        term: '',
        translation: 'Missing term',
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    expect(await vocabularyService.listVocabularyForLesson('lesson-nonexistent')).toEqual([]);
    expect(await vocabularyService.getVocabularyById('   ')).toBeNull();
    expect(await vocabularyService.vocabularyExists('   ')).toBe(false);
  });

  it('persists created vocabulary across a simulated app restart', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vocab-persist-test-'));
    const dbPath = path.join(tempDir, 'vocab.db');

    try {
      const db1 = createNodeSqliteClient(dbPath);
      await initializeDatabase({ client: db1 });
      const service1 = new DefaultVocabularyService(
        new SqliteVocabularyRepository(db1),
        new SqliteLanguageRepository(db1),
        new SqliteLessonRepository(db1),
      );
      await service1.createVocabulary({
        id: 'vocab-de-wasser',
        languageId: 'lang-de',
        term: 'Das Wasser',
        translation: 'The water',
        partOfSpeech: 'noun',
      });
      await db1.closeAsync();

      const db2 = createNodeSqliteClient(dbPath);
      await initializeDatabase({ client: db2 });
      const service2 = new DefaultVocabularyService(
        new SqliteVocabularyRepository(db2),
        new SqliteLanguageRepository(db2),
        new SqliteLessonRepository(db2),
      );
      const restored = await service2.getVocabularyById('vocab-de-wasser');
      expect(restored?.term).toBe('Das Wasser');
      expect(restored?.translation).toBe('The water');
      await db2.closeAsync();
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('supports listing vocabulary by course and selecting random practice items', async () => {
    const courseVocab = await vocabularyService.listVocabularyForCourse('course-es-foundations');
    expect(courseVocab.length).toBeGreaterThanOrEqual(4);
    expect(courseVocab.every((item) => item.languageId === 'lang-es')).toBe(true);

    const randomSample = await vocabularyService.getRandomVocabulary(3, {
      courseId: 'course-es-foundations',
    });
    expect(randomSample).toHaveLength(3);
    expect(new Set(randomSample.map((item) => item.id)).size).toBe(3);
  });

  it('throws NotImplementedError when no repository is wired', async () => {
    const unwired = new DefaultVocabularyService();
    await expect(unwired.listAllVocabulary()).rejects.toBeInstanceOf(NotImplementedError);
  });
});
