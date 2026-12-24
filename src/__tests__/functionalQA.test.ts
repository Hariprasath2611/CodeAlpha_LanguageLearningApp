import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

import { initializeDatabase } from '../database';
import {
  SqliteCourseRepository,
  SqliteLanguageRepository,
  SqliteLearningProgressRepository,
  SqliteLessonRepository,
  SqliteUserSettingsRepository,
  SqliteVocabularyProgressRepository,
  SqliteVocabularyRepository,
} from '../repositories';
import {
  DefaultCourseService,
  DefaultLearningProgressService,
  DefaultLessonService,
  DefaultSettingsService,
  DefaultVocabularyService,
  LanguageService,
} from '../services';
import { ConflictError, InvalidLanguageError, NotFoundError } from '../utils';
import { createNodeSqliteClient } from './helpers/nodeSqliteAdapter';

function buildServices(db: ReturnType<typeof createNodeSqliteClient>) {
  const languageRepo = new SqliteLanguageRepository(db);
  const settingsRepo = new SqliteUserSettingsRepository(db);
  const courseRepo = new SqliteCourseRepository(db);
  const lessonRepo = new SqliteLessonRepository(db);
  const vocabRepo = new SqliteVocabularyRepository(db);
  const vocabProgressRepo = new SqliteVocabularyProgressRepository(db);
  const lessonProgressRepo = new SqliteLearningProgressRepository(db);

  return {
    languageRepo,
    settingsRepo,
    courseRepo,
    lessonRepo,
    vocabRepo,
    vocabProgressRepo,
    lessonProgressRepo,
    languageService: new LanguageService(languageRepo, settingsRepo),
    courseService: new DefaultCourseService(courseRepo, languageRepo),
    lessonService: new DefaultLessonService(lessonRepo, courseRepo),
    vocabularyService: new DefaultVocabularyService(
      vocabRepo,
      languageRepo,
      lessonRepo,
      vocabProgressRepo,
    ),
    progressService: new DefaultLearningProgressService(lessonProgressRepo, lessonRepo),
    settingsService: new DefaultSettingsService(settingsRepo),
  };
}

describe('Day 21 Functional QA — Cross-Feature User Journeys', () => {
  it('completes full learning journey and restores every piece of state across restart', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'day21-qa-journey-'));
    const dbPath = path.join(tempDir, 'qa-journey.db');

    try {
      const db1 = createNodeSqliteClient(dbPath);
      await initializeDatabase({ client: db1 });
      const s1 = buildServices(db1);

      // 1. Select language
      const lang = await s1.languageService.selectLanguageByCode('ja');
      expect(lang.id).toBe('lang-ja');

      // 2. Discover & filter courses
      const courses = await s1.courseService.discoverCourses({
        languageId: lang.id,
        level: 'beginner',
        searchQuery: 'steps',
      });
      expect(courses.map((c) => c.id)).toEqual(['course-ja-foundations']);

      // 3. List lessons, navigate forward/back, and complete lesson 1
      const lessons = await s1.lessonService.listLessonsForCourse('course-ja-foundations');
      expect(lessons.length).toBe(3);
      const [first, second] = lessons;
      expect(first).toBeDefined();
      expect(second).toBeDefined();
      if (!first || !second) {
        return;
      }

      expect(await s1.lessonService.getPreviousLesson(first.id)).toBeNull();
      expect((await s1.lessonService.getNextLesson(first.id))?.id).toBe(second.id);

      await s1.progressService.markLessonInProgress(lang.id, 'course-ja-foundations', first.id);
      const completed = await s1.progressService.markLessonCompleted(
        lang.id,
        'course-ja-foundations',
        first.id,
        240,
      );
      expect(completed.status).toBe('completed');
      expect((await s1.progressService.getResumeLesson('course-ja-foundations'))?.id).toBe(
        second.id,
      );

      // 4. Discover vocabulary, search, random deck, and persist flashcard reviews
      const courseVocab = await s1.vocabularyService.listVocabularyForCourse(
        'course-ja-foundations',
      );
      expect(courseVocab.length).toBeGreaterThanOrEqual(5);

      const searchResults = await s1.vocabularyService.searchVocabulary('thank', {
        languageId: lang.id,
      });
      expect(searchResults.some((item) => item.id === 'vocab-ja-arigato')).toBe(true);

      const randomDeck = await s1.vocabularyService.getRandomVocabulary(3, {
        courseId: 'course-ja-foundations',
      });
      expect(randomDeck).toHaveLength(3);
      expect(new Set(randomDeck.map((v) => v.id)).size).toBe(3);

      await s1.vocabularyService.recordVocabularyReview('vocab-ja-arigato', 'practice_again');
      await s1.vocabularyService.recordVocabularyReview('vocab-ja-arigato', 'known');
      await s1.vocabularyService.recordVocabularyReview('vocab-ja-konnichiwa', 'known');

      // 5. Update settings (theme, text scale, goal, difficulty, reminders)
      await s1.settingsService.updateSettings({
        dailyGoalMinutes: 30,
        preferredDifficulty: 'intermediate',
        reminderEnabled: true,
        notificationsEnabled: false,
        soundEffectsEnabled: false,
        themePreference: 'dark',
        textScalePreference: 'large',
      });

      await db1.closeAsync();

      // 6. Restart app & verify consistency across all domains
      const db2 = createNodeSqliteClient(dbPath);
      await initializeDatabase({ client: db2 });
      const s2 = buildServices(db2);

      expect((await s2.languageService.getSelectedLanguage())?.id).toBe('lang-ja');
      expect(
        (await s2.progressService.getLessonProgress('course-ja-foundations', first.id))?.status,
      ).toBe('completed');
      expect((await s2.progressService.getResumeLesson('course-ja-foundations'))?.id).toBe(
        second.id,
      );

      const vocabSummary = await s2.vocabularyService.getVocabularyProgressSummary({
        courseId: 'course-ja-foundations',
      });
      expect(vocabSummary.knownCount).toBe(2);
      expect(vocabSummary.totalReviews).toBe(3);

      const settings = await s2.settingsService.getSettings();
      expect(settings.selectedLanguageId).toBe('lang-ja');
      expect(settings.dailyGoalMinutes).toBe(30);
      expect(settings.preferredDifficulty).toBe('intermediate');
      expect(settings.reminderEnabled).toBe(true);
      expect(settings.notificationsEnabled).toBe(false);
      expect(settings.soundEffectsEnabled).toBe(false);
      expect(settings.themePreference).toBe('dark');
      expect(settings.textScalePreference).toBe('large');

      await db2.closeAsync();
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('handles duplicate operations, invalid links, empty views, and stale language cleanup', async () => {
    const db = createNodeSqliteClient(':memory:');
    try {
      await initializeDatabase({ client: db });
      const s = buildServices(db);

      // Duplicate course, lesson, and vocabulary creation rejected with ConflictError
      await expect(
        s.courseService.createCourse({
          id: 'course-dup-title',
          languageId: 'lang-es',
          title: 'spanish essentials',
          level: 'beginner',
        }),
      ).rejects.toBeInstanceOf(ConflictError);

      await expect(
        s.lessonService.createLesson({
          id: 'lesson-dup-title',
          courseId: 'course-es-foundations',
          title: 'essential greetings',
        }),
      ).rejects.toBeInstanceOf(ConflictError);

      await expect(
        s.vocabularyService.createVocabulary({
          id: 'vocab-dup-term',
          languageId: 'lang-es',
          term: 'hola',
          translation: 'Hello dup',
        }),
      ).rejects.toBeInstanceOf(ConflictError);

      // Invalid foreign entities handled cleanly with domain errors
      await expect(
        s.courseService.createCourse({
          languageId: 'lang-nope',
          title: 'Ghost Course',
          level: 'beginner',
        }),
      ).rejects.toBeInstanceOf(InvalidLanguageError);

      await expect(
        s.lessonService.createLesson({
          courseId: 'course-nope',
          title: 'Ghost Lesson',
        }),
      ).rejects.toBeInstanceOf(NotFoundError);

      // Empty results for unknown scopes
      expect(await s.courseService.discoverCourses({ languageId: 'lang-nope' })).toEqual([]);
      expect(await s.lessonService.listLessonsForCourse('course-nope')).toEqual([]);
      expect(await s.vocabularyService.listVocabularyForCourse('course-nope')).toEqual([]);
      expect(await s.vocabularyService.searchVocabulary('zzzz-not-found')).toEqual([]);

      // SQL injection strings in search return empty results without damaging data
      expect(await s.courseService.searchCourses("' OR 1=1; DROP TABLE courses; --")).toEqual([]);
      expect(await s.vocabularyService.searchVocabulary("' OR 1=1; DROP TABLE vocabulary; --")).toEqual(
        [],
      );
      expect((await s.courseService.listAllCourses()).length).toBeGreaterThan(0);

      // Switching away / deactivating selected language clears stale selection safely
      await s.languageService.selectLanguage('lang-de');
      await s.languageService.updateLanguage('lang-de', { isActive: false });
      const resolution = await s.languageService.resolveSelectedLanguage();
      expect(resolution.language).toBeNull();

      // Re-selecting inactive language is rejected
      await expect(s.languageService.selectLanguage('lang-de')).rejects.toBeInstanceOf(
        InvalidLanguageError,
      );
    } finally {
      await db.closeAsync();
    }
  });

  it('prevents duplicate lesson completions from losing completedAt or creating duplicate rows', async () => {
    const db = createNodeSqliteClient(':memory:');
    try {
      await initializeDatabase({ client: db });
      const s = buildServices(db);

      const first = await s.progressService.markLessonCompleted(
        'lang-es',
        'course-es-foundations',
        'lesson-es-1-greetings',
        120,
      );
      const second = await s.progressService.markLessonCompleted(
        'lang-es',
        'course-es-foundations',
        'lesson-es-1-greetings',
        0,
      );

      expect(second.id).toBe(first.id);
      expect(second.completedAt).toBe(first.completedAt);
      expect(second.timeSpentSeconds).toBe(120);

      const courseRecords = await s.progressService.getCourseProgress('course-es-foundations');
      expect(courseRecords).toHaveLength(1);
    } finally {
      await db.closeAsync();
    }
  });
});
