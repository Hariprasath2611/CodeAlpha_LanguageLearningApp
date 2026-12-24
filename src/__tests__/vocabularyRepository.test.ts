import { initializeDatabase, type DatabaseClient } from '../database';
import {
  SqliteCourseRepository,
  SqliteLanguageRepository,
  SqliteLessonRepository,
  SqliteVocabularyRepository,
} from '../repositories';
import {
  ConflictError,
  DatabaseError,
  NotFoundError,
  ValidationError,
} from '../utils';
import { createNodeSqliteClient } from './helpers/nodeSqliteAdapter';

describe('SqliteVocabularyRepository', () => {
  let db: DatabaseClient;
  let languageRepo: SqliteLanguageRepository;
  let lessonRepo: SqliteLessonRepository;
  let vocabRepo: SqliteVocabularyRepository;

  beforeEach(async () => {
    db = createNodeSqliteClient(':memory:');
    await initializeDatabase({ client: db, skipSeed: true });
    languageRepo = new SqliteLanguageRepository(db);
    const courseRepo = new SqliteCourseRepository(db);
    lessonRepo = new SqliteLessonRepository(db);
    vocabRepo = new SqliteVocabularyRepository(db);

    await languageRepo.create({
      id: 'lang-es',
      code: 'es',
      name: 'Spanish',
      nativeName: 'Español',
    });
    await languageRepo.create({
      id: 'lang-fr',
      code: 'fr',
      name: 'French',
      nativeName: 'Français',
    });
    await courseRepo.createCourse({
      id: 'course-es-1',
      languageId: 'lang-es',
      title: 'Spanish Basics',
      level: 'beginner',
    });
    await lessonRepo.createLesson({
      id: 'lesson-es-1',
      courseId: 'course-es-1',
      title: 'Greetings',
    });
  });

  afterEach(async () => {
    await db.closeAsync();
  });

  it('supports full CRUD lifecycle and existence checks', async () => {
    const created = await vocabRepo.createVocabulary({
      languageId: 'lang-es',
      lessonId: 'lesson-es-1',
      term: 'Hola',
      translation: 'Hello',
      pronunciation: 'OH-lah',
      partOfSpeech: 'interjection',
      exampleSentence: 'Hola, amigo.',
      exampleTranslation: 'Hello, friend.',
      difficultyScore: 1,
    });

    expect(created.id).toBe('vocab-es-hola');
    expect(await vocabRepo.vocabularyExists(created.id)).toBe(true);
    expect(await vocabRepo.getVocabularyById(created.id)).toEqual(created);
    expect(await vocabRepo.getVocabularyCount({ languageId: 'lang-es' })).toBe(1);

    const updated = await vocabRepo.updateVocabulary(created.id, {
      translation: 'Hello / Hi',
      difficultyScore: 2,
      lessonId: null,
    });
    expect(updated.translation).toBe('Hello / Hi');
    expect(updated.difficultyScore).toBe(2);
    expect(updated.lessonId).toBeNull();

    expect(await vocabRepo.deleteVocabulary(created.id)).toBe(true);
    expect(await vocabRepo.deleteVocabulary(created.id)).toBe(false);
    expect(await vocabRepo.vocabularyExists(created.id)).toBe(false);
  });

  it('filters by language, lesson, part of speech, difficulty, and search safely', async () => {
    await vocabRepo.createVocabulary({
      id: 'v-es-1',
      languageId: 'lang-es',
      lessonId: 'lesson-es-1',
      term: 'Gracias',
      translation: 'Thank you',
      partOfSpeech: 'interjection',
      exampleSentence: 'Gracias por 100% ayuda.',
      difficultyScore: 1,
    });
    await vocabRepo.createVocabulary({
      id: 'v-es-2',
      languageId: 'lang-es',
      term: 'Estación',
      translation: 'Station',
      partOfSpeech: 'noun',
      difficultyScore: 3,
    });
    await vocabRepo.createVocabulary({
      id: 'v-fr-1',
      languageId: 'lang-fr',
      term: 'Merci',
      translation: 'Thank you',
      partOfSpeech: 'interjection',
      difficultyScore: 1,
    });

    expect((await vocabRepo.getVocabularyByLesson('lesson-es-1')).map((v) => v.id)).toEqual([
      'v-es-1',
    ]);
    expect(
      (await vocabRepo.getVocabularyByLanguage('lang-es', { partOfSpeech: 'noun' })).map(
        (v) => v.id,
      ),
    ).toEqual(['v-es-2']);
    expect(
      (await vocabRepo.getVocabularyByLanguage('lang-es', { maxDifficulty: 1 })).map(
        (v) => v.id,
      ),
    ).toEqual(['v-es-1']);

    // Search matches translation + escapes % wildcard
    expect((await vocabRepo.searchVocabulary('thank', { languageId: 'lang-es' })).map((v) => v.id)).toEqual([
      'v-es-1',
    ]);
    expect((await vocabRepo.searchVocabulary('100%')).map((v) => v.id)).toEqual(['v-es-1']);

    // SQL injection safety
    expect(await vocabRepo.searchVocabulary("' OR '1'='1'; DROP TABLE vocabulary; --")).toEqual([]);
    expect(await vocabRepo.getAllVocabulary()).toHaveLength(3);
  });

  it('prevents case-insensitive duplicate terms per language and validates inputs', async () => {
    await vocabRepo.createVocabulary({
      id: 'v-es-agua',
      languageId: 'lang-es',
      term: 'Agua',
      translation: 'Water',
    });

    await expect(
      vocabRepo.createVocabulary({
        id: 'v-es-agua-dup',
        languageId: 'lang-es',
        term: 'agua',
        translation: 'Water dup',
      }),
    ).rejects.toBeInstanceOf(ConflictError);

    // Same term allowed in another language
    const fr = await vocabRepo.createVocabulary({
      id: 'v-fr-agua',
      languageId: 'lang-fr',
      term: 'Agua',
      translation: 'Water (loanword)',
    });
    expect(fr.languageId).toBe('lang-fr');

    await expect(
      vocabRepo.createVocabulary({
        languageId: 'lang-es',
        term: '   ',
        translation: 'Empty',
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      vocabRepo.createVocabulary({
        languageId: 'lang-es',
        term: 'Sol',
        translation: 'Sun',
        difficultyScore: 6,
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      vocabRepo.updateVocabulary('v-missing', { translation: 'Nope' }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('enforces FK constraints, nulls lesson_id on lesson delete, and cascades on language delete', async () => {
    await expect(
      vocabRepo.createVocabulary({
        languageId: 'lang-missing',
        term: 'Ghost',
        translation: 'Ghost',
      }),
    ).rejects.toMatchObject({ code: 'FOREIGN_KEY_ERROR' });

    await expect(
      vocabRepo.createVocabulary({
        languageId: 'lang-missing',
        term: 'Ghost 2',
        translation: 'Ghost',
      }),
    ).rejects.toBeInstanceOf(DatabaseError);

    await vocabRepo.createVocabulary({
      id: 'v-link',
      languageId: 'lang-es',
      lessonId: 'lesson-es-1',
      term: 'Adiós',
      translation: 'Goodbye',
    });

    await lessonRepo.deleteLesson('lesson-es-1');
    const afterLessonDelete = await vocabRepo.getVocabularyById('v-link');
    expect(afterLessonDelete?.lessonId).toBeNull();

    await languageRepo.delete('lang-es');
    expect(await vocabRepo.getVocabularyById('v-link')).toBeNull();
  });
});
