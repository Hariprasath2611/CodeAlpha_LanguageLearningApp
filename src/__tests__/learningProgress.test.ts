import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

import { initializeDatabase, type DatabaseClient } from '../database';
import {
  SqliteLearningProgressRepository,
  SqliteLessonRepository,
} from '../repositories';
import { DefaultLearningProgressService } from '../services';
import { DatabaseError, NotImplementedError, ValidationError } from '../utils';
import { createNodeSqliteClient } from './helpers/nodeSqliteAdapter';

describe('Learning progress tracking and lesson completion', () => {
  let db: DatabaseClient;
  let progressRepo: SqliteLearningProgressRepository;
  let lessonRepo: SqliteLessonRepository;
  let progressService: DefaultLearningProgressService;

  beforeEach(async () => {
    db = createNodeSqliteClient(':memory:');
    await initializeDatabase({ client: db });
    progressRepo = new SqliteLearningProgressRepository(db);
    lessonRepo = new SqliteLessonRepository(db);
    progressService = new DefaultLearningProgressService(progressRepo, lessonRepo);
  });

  afterEach(async () => {
    await db.closeAsync();
  });

  it('tracks lesson lifecycle from in_progress to completed without downgrading', async () => {
    const started = await progressService.markLessonInProgress(
      'lang-es',
      'course-es-foundations',
      'lesson-es-1-greetings',
    );
    expect(started.status).toBe('in_progress');
    expect(started.lastStudiedAt).toBeTruthy();
    expect(started.completedAt).toBeNull();
    expect(started.attempts).toBe(1);

    const completed = await progressService.markLessonCompleted(
      'lang-es',
      'course-es-foundations',
      'lesson-es-1-greetings',
      180,
    );
    expect(completed.status).toBe('completed');
    expect(completed.completedAt).toBeTruthy();
    expect(completed.timeSpentSeconds).toBe(180);

    // Reopening a completed lesson keeps completed status and original completedAt timestamp
    const reopened = await progressService.markLessonInProgress(
      'lang-es',
      'course-es-foundations',
      'lesson-es-1-greetings',
    );
    expect(reopened.status).toBe('completed');
    expect(reopened.completedAt).toBe(completed.completedAt);
    expect(reopened.attempts).toBe(2);
    expect(reopened.timeSpentSeconds).toBe(180);
  });

  it('retrieves course progress map, last completed lesson, and resume lesson', async () => {
    // Initially resumes at lesson 1
    expect((await progressService.getResumeLesson('course-es-foundations'))?.id).toBe(
      'lesson-es-1-greetings',
    );
    expect(await progressService.getLastCompletedLesson('course-es-foundations')).toBeNull();

    // Complete lesson 1 and 2
    await progressService.markLessonCompleted(
      'lang-es',
      'course-es-foundations',
      'lesson-es-1-greetings',
    );
    await progressService.markLessonCompleted(
      'lang-es',
      'course-es-foundations',
      'lesson-es-2-introductions',
    );

    const statusMap = await progressService.getCourseLessonStatusMap('course-es-foundations');
    expect(statusMap).toEqual({
      'lesson-es-1-greetings': 'completed',
      'lesson-es-2-introductions': 'completed',
    });

    expect((await progressService.getLastCompletedLesson('course-es-foundations'))?.id).toBe(
      'lesson-es-2-introductions',
    );
    expect((await progressService.getResumeLesson('course-es-foundations'))?.id).toBe(
      'lesson-es-3-numbers',
    );

    // Complete remaining lessons -> resumeLesson returns null
    await progressService.markLessonCompleted(
      'lang-es',
      'course-es-foundations',
      'lesson-es-3-numbers',
    );
    await progressService.markLessonCompleted(
      'lang-es',
      'course-es-foundations',
      'lesson-es-4-present-tense',
    );
    expect(await progressService.getResumeLesson('course-es-foundations')).toBeNull();
  });

  it('computes accurate language progress summaries including completed courses', async () => {
    // Complete all 2 lessons in Spanish Travel course
    await progressService.markLessonCompleted(
      'lang-es',
      'course-es-travel',
      'lesson-es-travel-1-cafe',
      120,
    );
    await progressService.markLessonCompleted(
      'lang-es',
      'course-es-travel',
      'lesson-es-travel-2-directions',
      90,
    );

    const summary = await progressService.getLanguageSummary('lang-es');
    expect(summary.languageId).toBe('lang-es');
    expect(summary.totalCourses).toBe(3);
    expect(summary.completedCourses).toBe(1);
    expect(summary.totalLessons).toBe(6);
    expect(summary.completedLessons).toBe(2);
    expect(summary.totalTimeSpentSeconds).toBe(210);
  });

  it('validates inputs and enforces foreign-key constraints', async () => {
    await expect(
      progressRepo.upsert({
        languageId: 'lang-es',
        courseId: 'course-es-foundations',
        lessonId: 'lesson-es-1-greetings',
        status: 'completed',
        score: 120,
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      progressRepo.upsert({
        languageId: 'lang-es',
        courseId: 'course-es-foundations',
        lessonId: 'lesson-missing',
        status: 'completed',
      }),
    ).rejects.toMatchObject({ code: 'FOREIGN_KEY_ERROR' });

    await expect(
      progressRepo.upsert({
        languageId: 'lang-es',
        courseId: 'course-es-foundations',
        lessonId: 'lesson-missing-2',
        status: 'completed',
      }),
    ).rejects.toBeInstanceOf(DatabaseError);
  });

  it('persists lesson completion across a simulated app restart', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'progress-persist-test-'));
    const dbPath = path.join(tempDir, 'progress.db');

    try {
      const db1 = createNodeSqliteClient(dbPath);
      await initializeDatabase({ client: db1 });
      const service1 = new DefaultLearningProgressService(
        new SqliteLearningProgressRepository(db1),
        new SqliteLessonRepository(db1),
      );
      await service1.markLessonCompleted(
        'lang-fr',
        'course-fr-foundations',
        'lesson-fr-1-greetings',
        140,
      );
      await db1.closeAsync();

      const db2 = createNodeSqliteClient(dbPath);
      await initializeDatabase({ client: db2 });
      const service2 = new DefaultLearningProgressService(
        new SqliteLearningProgressRepository(db2),
        new SqliteLessonRepository(db2),
      );
      const restored = await service2.getLessonProgress(
        'course-fr-foundations',
        'lesson-fr-1-greetings',
      );
      expect(restored?.status).toBe('completed');
      expect(restored?.timeSpentSeconds).toBe(140);
      expect((await service2.getResumeLesson('course-fr-foundations'))?.id).toBe(
        'lesson-fr-2-nasals',
      );
      await db2.closeAsync();
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('sanitizes non-finite, negative, and fractional time deltas on lesson completion', async () => {
    const initial = await progressService.markLessonCompleted(
      'lang-es',
      'course-es-foundations',
      'lesson-es-1-greetings',
      Number.NaN,
    );
    expect(initial.timeSpentSeconds).toBe(0);
    expect(initial.status).toBe('completed');

    const afterInfinity = await progressService.markLessonCompleted(
      'lang-es',
      'course-es-foundations',
      'lesson-es-1-greetings',
      Number.POSITIVE_INFINITY,
    );
    expect(afterInfinity.timeSpentSeconds).toBe(0);
    expect(afterInfinity.completedAt).toBe(initial.completedAt);

    const afterNegative = await progressService.markLessonCompleted(
      'lang-es',
      'course-es-foundations',
      'lesson-es-1-greetings',
      -45,
    );
    expect(afterNegative.timeSpentSeconds).toBe(0);

    const afterFraction = await progressService.markLessonCompleted(
      'lang-es',
      'course-es-foundations',
      'lesson-es-1-greetings',
      42.9,
    );
    expect(afterFraction.timeSpentSeconds).toBe(42);
    expect(afterFraction.completedAt).toBe(initial.completedAt);
    expect(afterFraction.attempts).toBe(1);
  });

  it('throws NotImplementedError when no repository is wired', async () => {
    const unwired = new DefaultLearningProgressService();
    await expect(unwired.getCourseProgress('course-es-foundations')).rejects.toBeInstanceOf(
      NotImplementedError,
    );
  });
});
