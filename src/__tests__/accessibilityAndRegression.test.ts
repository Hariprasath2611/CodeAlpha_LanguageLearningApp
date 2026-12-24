import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

import {
  COLORS,
  DARK_COLORS,
  MIN_TOUCH_TARGET,
  TEXT_SCALE_MULTIPLIERS,
  getThemeColors,
} from '../constants';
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
import {
  buildProgressAccessibilityLabel,
  getScaledFontSize,
  getStatusBarStyleForScheme,
  resolveColorScheme,
} from '../utils';
import { createNodeSqliteClient } from './helpers/nodeSqliteAdapter';

describe('Accessibility helpers and Phase 1 regression flow', () => {
  it('resolves theme palettes, status bar contrast, touch targets, and font scaling accurately', () => {
    expect(resolveColorScheme('light', 'dark')).toBe('light');
    expect(resolveColorScheme('dark', 'light')).toBe('dark');
    expect(resolveColorScheme('system', 'dark')).toBe('dark');
    expect(resolveColorScheme('system', 'light')).toBe('light');
    expect(resolveColorScheme('system', null)).toBe('light');

    expect(getThemeColors('light')).toBe(COLORS);
    expect(getThemeColors('dark')).toBe(DARK_COLORS);
    expect(Object.keys(DARK_COLORS).sort()).toEqual(Object.keys(COLORS).sort());
    expect(DARK_COLORS.background).not.toBe(COLORS.background);

    expect(getStatusBarStyleForScheme('dark')).toBe('light');
    expect(getStatusBarStyleForScheme('light')).toBe('dark');

    expect(MIN_TOUCH_TARGET).toBeGreaterThanOrEqual(44);
    expect(getScaledFontSize(16, 'small')).toBe(
      Math.round(16 * TEXT_SCALE_MULTIPLIERS.small * 10) / 10,
    );
    expect(getScaledFontSize(16, 'normal')).toBe(16);
    expect(getScaledFontSize(16, 'large')).toBe(
      Math.round(16 * TEXT_SCALE_MULTIPLIERS.large * 10) / 10,
    );

    expect(buildProgressAccessibilityLabel(2, 4, 'lessons')).toBe(
      '2 of 4 lessons completed, 50 percent',
    );
    expect(buildProgressAccessibilityLabel(0, 0, 'lessons')).toBe(
      '0 of 0 lessons completed',
    );
  });

  it('completes an end-to-end Phase 1 flow (Days 16-20) and persists across restart', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'phase1-regression-'));
    const dbPath = path.join(tempDir, 'phase1.db');

    try {
      // Session 1: Language -> Course -> Lesson -> Completion -> Vocab -> Flashcards -> Settings
      const db1 = createNodeSqliteClient(dbPath);
      const init1 = await initializeDatabase({ client: db1 });
      expect(init1.health.schemaVersion).toBe(6);

      const langRepo1 = new SqliteLanguageRepository(db1);
      const settingsRepo1 = new SqliteUserSettingsRepository(db1);
      const courseRepo1 = new SqliteCourseRepository(db1);
      const lessonRepo1 = new SqliteLessonRepository(db1);
      const vocabRepo1 = new SqliteVocabularyRepository(db1);
      const vocabProgRepo1 = new SqliteVocabularyProgressRepository(db1);
      const lessonProgRepo1 = new SqliteLearningProgressRepository(db1);

      const langService1 = new LanguageService(langRepo1, settingsRepo1);
      const courseService1 = new DefaultCourseService(courseRepo1, langRepo1);
      const lessonService1 = new DefaultLessonService(lessonRepo1, courseRepo1);
      const vocabService1 = new DefaultVocabularyService(
        vocabRepo1,
        langRepo1,
        lessonRepo1,
        vocabProgRepo1,
      );
      const progressService1 = new DefaultLearningProgressService(lessonProgRepo1, lessonRepo1);
      const settingsService1 = new DefaultSettingsService(settingsRepo1);

      const spanish = await langService1.selectLanguageByCode('es');
      expect(spanish.id).toBe('lang-es');

      const beginnerCourses = await courseService1.discoverCourses({
        languageId: spanish.id,
        level: 'beginner',
      });
      expect(beginnerCourses[0]?.id).toBe('course-es-foundations');

      const lessons = await lessonService1.listLessonsForCourse('course-es-foundations');
      expect(lessons.length).toBeGreaterThanOrEqual(4);
      const firstLesson = lessons[0];
      const secondLesson = lessons[1];
      expect(firstLesson).toBeDefined();
      expect(secondLesson).toBeDefined();
      if (!firstLesson || !secondLesson) {
        return;
      }

      expect((await lessonService1.getNextLesson(firstLesson.id))?.id).toBe(secondLesson.id);
      await progressService1.markLessonInProgress(spanish.id, 'course-es-foundations', firstLesson.id);
      await progressService1.markLessonCompleted(
        spanish.id,
        'course-es-foundations',
        firstLesson.id,
        120,
      );

      const courseVocab = await vocabService1.listVocabularyForCourse('course-es-foundations');
      expect(courseVocab.length).toBeGreaterThanOrEqual(4);

      const searchMatch = await vocabService1.searchVocabulary('hello', {
        languageId: spanish.id,
      });
      expect(searchMatch.some((v) => v.id === 'vocab-es-hola')).toBe(true);

      const randomDeck = await vocabService1.getRandomVocabulary(2, {
        courseId: 'course-es-foundations',
      });
      expect(randomDeck).toHaveLength(2);

      await vocabService1.recordVocabularyReview('vocab-es-hola', 'practice_again');
      await vocabService1.recordVocabularyReview('vocab-es-hola', 'known');

      await settingsService1.updateSettings({
        dailyGoalMinutes: 30,
        preferredDifficulty: 'intermediate',
        themePreference: 'dark',
        textScalePreference: 'large',
        reminderEnabled: true,
      });

      await db1.closeAsync();

      // Session 2: reopen DB and verify full state survived restart
      const db2 = createNodeSqliteClient(dbPath);
      await initializeDatabase({ client: db2 });

      const langService2 = new LanguageService(
        new SqliteLanguageRepository(db2),
        new SqliteUserSettingsRepository(db2),
      );
      const progressService2 = new DefaultLearningProgressService(
        new SqliteLearningProgressRepository(db2),
        new SqliteLessonRepository(db2),
      );
      const vocabService2 = new DefaultVocabularyService(
        new SqliteVocabularyRepository(db2),
        new SqliteLanguageRepository(db2),
        new SqliteLessonRepository(db2),
        new SqliteVocabularyProgressRepository(db2),
      );
      const settingsService2 = new DefaultSettingsService(
        new SqliteUserSettingsRepository(db2),
      );

      expect((await langService2.getSelectedLanguage())?.code).toBe('es');
      expect((await progressService2.getResumeLesson('course-es-foundations'))?.id).toBe(
        secondLesson.id,
      );
      const cardProgress = await vocabService2.getVocabularyProgress('vocab-es-hola');
      expect(cardProgress?.status).toBe('known');
      expect(cardProgress?.reviewCount).toBe(2);

      const settings = await settingsService2.getSettings();
      expect(settings.dailyGoalMinutes).toBe(30);
      expect(settings.preferredDifficulty).toBe('intermediate');
      expect(settings.themePreference).toBe('dark');
      expect(settings.textScalePreference).toBe('large');
      expect(settings.reminderEnabled).toBe(true);

      await db2.closeAsync();
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
