import { useCallback, useEffect, useState } from 'react';

import { initializeDatabase, type DatabaseHealthReport } from '../database';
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
  type CourseService,
  type LearningProgressService,
  type LessonService,
  type SettingsService,
  type VocabularyService,
} from '../services';
import type { AsyncStatus } from '../types';
import { getUserFriendlyErrorMessage, logger } from '../utils';

export interface AppInitializationState {
  readonly status: AsyncStatus;
  readonly error: string | null;
  readonly health: DatabaseHealthReport | null;
  readonly languageService: LanguageService | null;
  readonly courseService: CourseService | null;
  readonly lessonService: LessonService | null;
  readonly vocabularyService: VocabularyService | null;
  readonly learningProgressService: LearningProgressService | null;
  readonly settingsService: SettingsService | null;
  readonly retry: () => void;
}

export function useAppInitialization(): AppInitializationState {
  const [status, setStatus] = useState<AsyncStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<DatabaseHealthReport | null>(null);
  const [languageService, setLanguageService] = useState<LanguageService | null>(null);
  const [courseService, setCourseService] = useState<CourseService | null>(null);
  const [lessonService, setLessonService] = useState<LessonService | null>(null);
  const [vocabularyService, setVocabularyService] = useState<VocabularyService | null>(null);
  const [learningProgressService, setLearningProgressService] =
    useState<LearningProgressService | null>(null);
  const [settingsService, setSettingsService] = useState<SettingsService | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    async function bootstrap(): Promise<void> {
      setStatus('loading');
      setError(null);

      try {
        const result = await initializeDatabase();
        const languageRepo = new SqliteLanguageRepository(result.db);
        const settingsRepo = new SqliteUserSettingsRepository(result.db);
        const courseRepo = new SqliteCourseRepository(result.db);
        const lessonRepo = new SqliteLessonRepository(result.db);
        const vocabularyRepo = new SqliteVocabularyRepository(result.db);
        const vocabularyProgressRepo = new SqliteVocabularyProgressRepository(result.db);
        const progressRepo = new SqliteLearningProgressRepository(result.db);

        const langService = new LanguageService(languageRepo, settingsRepo);
        const nextCourseService = new DefaultCourseService(courseRepo, languageRepo);
        const nextLessonService = new DefaultLessonService(lessonRepo, courseRepo);
        const nextVocabularyService = new DefaultVocabularyService(
          vocabularyRepo,
          languageRepo,
          lessonRepo,
          vocabularyProgressRepo,
        );
        const nextProgressService = new DefaultLearningProgressService(progressRepo, lessonRepo);
        const nextSettingsService = new DefaultSettingsService(settingsRepo);

        if (!active) {
          return;
        }

        setHealth(result.health);
        setLanguageService(langService);
        setCourseService(nextCourseService);
        setLessonService(nextLessonService);
        setVocabularyService(nextVocabularyService);
        setLearningProgressService(nextProgressService);
        setSettingsService(nextSettingsService);
        setStatus('success');
      } catch (err) {
        logger.error('Application initialization failed', { error: err });
        if (!active) {
          return;
        }
        setError(getUserFriendlyErrorMessage(err));
        setStatus('error');
      }
    }

    void bootstrap();

    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setAttempt((prev) => prev + 1);
  }, []);

  return {
    status,
    error,
    health,
    languageService,
    courseService,
    lessonService,
    vocabularyService,
    learningProgressService,
    settingsService,
    retry,
  };
}
