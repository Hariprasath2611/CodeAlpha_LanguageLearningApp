import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

import { initializeDatabase, type DatabaseClient } from '../database';
import {
  SqliteLanguageRepository,
  SqliteLessonRepository,
  SqliteVocabularyProgressRepository,
  SqliteVocabularyRepository,
} from '../repositories';
import { DefaultVocabularyService } from '../services';
import {
  DatabaseError,
  NotFoundError,
  NotImplementedError,
  ValidationError,
} from '../utils';
import { createNodeSqliteClient } from './helpers/nodeSqliteAdapter';

describe('Persistent vocabulary flashcard progress', () => {
  let db: DatabaseClient;
  let progressRepo: SqliteVocabularyProgressRepository;
  let vocabRepo: SqliteVocabularyRepository;
  let vocabularyService: DefaultVocabularyService;

  beforeEach(async () => {
    db = createNodeSqliteClient(':memory:');
    await initializeDatabase({ client: db });
    vocabRepo = new SqliteVocabularyRepository(db);
    progressRepo = new SqliteVocabularyProgressRepository(db);
    vocabularyService = new DefaultVocabularyService(
      vocabRepo,
      new SqliteLanguageRepository(db),
      new SqliteLessonRepository(db),
      progressRepo,
    );
  });

  afterEach(async () => {
    await db.closeAsync();
  });

  it('persists known/practice_again status, increments review count, and updates lastReviewedAt', async () => {
    const first = await progressRepo.recordReview({
      vocabularyId: 'vocab-es-hola',
      status: 'practice_again',
      reviewedAt: '2026-12-24T08:00:00.000Z',
    });

    expect(first.status).toBe('practice_again');
    expect(first.reviewCount).toBe(1);
    expect(first.lastReviewedAt).toBe('2026-12-24T08:00:00.000Z');

    const second = await progressRepo.recordReview({
      vocabularyId: 'vocab-es-hola',
      status: 'known',
      reviewedAt: '2026-12-24T09:15:00.000Z',
    });

    expect(second.status).toBe('known');
    expect(second.reviewCount).toBe(2);
    expect(second.lastReviewedAt).toBe('2026-12-24T09:15:00.000Z');
    expect(second.createdAt).toBe(first.createdAt);

    const third = await vocabularyService.recordVocabularyReview(
      'vocab-es-hola',
      'practice_again',
    );
    expect(third.status).toBe('practice_again');
    expect(third.reviewCount).toBe(3);
  });

  it('computes accurate vocabulary progress summaries by language, course, and lesson', async () => {
    await vocabularyService.recordVocabularyReview('vocab-es-hola', 'known');
    await vocabularyService.recordVocabularyReview('vocab-es-hola', 'known');
    await vocabularyService.recordVocabularyReview('vocab-es-buenos-dias', 'practice_again');
    await vocabularyService.recordVocabularyReview('vocab-es-cuenta', 'known');

    const lessonSummary = await vocabularyService.getVocabularyProgressSummary({
      lessonId: 'lesson-es-1-greetings',
    });
    expect(lessonSummary).toEqual({
      totalVocabulary: 2,
      reviewedCount: 2,
      knownCount: 1,
      practiceAgainCount: 1,
      unreviewedCount: 0,
      totalReviews: 3,
    });

    const courseSummary = await vocabularyService.getVocabularyProgressSummary({
      courseId: 'course-es-foundations',
    });
    expect(courseSummary.totalVocabulary).toBe(6);
    expect(courseSummary.reviewedCount).toBe(2);
    expect(courseSummary.knownCount).toBe(1);
    expect(courseSummary.practiceAgainCount).toBe(1);
    expect(courseSummary.unreviewedCount).toBe(4);
    expect(courseSummary.totalReviews).toBe(3);

    const languageSummary = await vocabularyService.getVocabularyProgressSummary({
      languageId: 'lang-es',
    });
    expect(languageSummary.totalVocabulary).toBe(8);
    expect(languageSummary.reviewedCount).toBe(3);
    expect(languageSummary.knownCount).toBe(2);
    expect(languageSummary.practiceAgainCount).toBe(1);
    expect(languageSummary.unreviewedCount).toBe(5);
    expect(languageSummary.totalReviews).toBe(4);

    const progressMap = await vocabularyService.getVocabularyProgressMap({
      lessonId: 'lesson-es-1-greetings',
    });
    expect(Object.keys(progressMap).sort()).toEqual([
      'vocab-es-buenos-dias',
      'vocab-es-hola',
    ]);
  });

  it('enforces FK constraints, validates status, cascades deletes, and supports reset', async () => {
    await expect(
      progressRepo.recordReview({
        vocabularyId: 'vocab-missing',
        status: 'known',
      }),
    ).rejects.toMatchObject({ code: 'FOREIGN_KEY_ERROR' });

    await expect(
      progressRepo.recordReview({
        vocabularyId: 'vocab-missing-2',
        status: 'known',
      }),
    ).rejects.toBeInstanceOf(DatabaseError);

    await expect(
      vocabularyService.recordVocabularyReview('vocab-missing', 'known'),
    ).rejects.toBeInstanceOf(NotFoundError);

    await expect(
      progressRepo.recordReview({
        vocabularyId: 'vocab-es-hola',
        status: 'mastered' as 'known',
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await vocabularyService.recordVocabularyReview('vocab-es-hola', 'known');
    expect(await progressRepo.resetProgress('vocab-es-hola')).toBe(true);
    expect(await vocabularyService.getVocabularyProgress('vocab-es-hola')).toBeNull();

    // Cascade delete when parent vocabulary item is removed
    await vocabularyService.recordVocabularyReview('vocab-es-gracias', 'practice_again');
    await vocabRepo.deleteVocabulary('vocab-es-gracias');
    expect(await progressRepo.getByVocabularyId('vocab-es-gracias')).toBeNull();
  });

  it('persists flashcard progress across a simulated app restart using a file-backed DB', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vocab-progress-restart-'));
    const dbPath = path.join(tempDir, 'vocab-progress.db');

    try {
      const db1 = createNodeSqliteClient(dbPath);
      await initializeDatabase({ client: db1 });
      const service1 = new DefaultVocabularyService(
        new SqliteVocabularyRepository(db1),
        new SqliteLanguageRepository(db1),
        new SqliteLessonRepository(db1),
        new SqliteVocabularyProgressRepository(db1),
      );
      await service1.recordVocabularyReview('vocab-fr-bonjour', 'practice_again');
      await service1.recordVocabularyReview('vocab-fr-bonjour', 'known');
      await db1.closeAsync();

      const db2 = createNodeSqliteClient(dbPath);
      await initializeDatabase({ client: db2 });
      const service2 = new DefaultVocabularyService(
        new SqliteVocabularyRepository(db2),
        new SqliteLanguageRepository(db2),
        new SqliteLessonRepository(db2),
        new SqliteVocabularyProgressRepository(db2),
      );
      const restored = await service2.getVocabularyProgress('vocab-fr-bonjour');
      expect(restored?.status).toBe('known');
      expect(restored?.reviewCount).toBe(2);
      expect(restored?.lastReviewedAt).toBeTruthy();

      const summary = await service2.getVocabularyProgressSummary({
        languageId: 'lang-fr',
      });
      expect(summary.knownCount).toBe(1);
      expect(summary.totalReviews).toBe(2);
      await db2.closeAsync();
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('rejects empty or invalid reviewedAt timestamps', async () => {
    await expect(
      progressRepo.recordReview({
        vocabularyId: 'vocab-es-hola',
        status: 'known',
        reviewedAt: '',
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      progressRepo.recordReview({
        vocabularyId: 'vocab-es-hola',
        status: 'known',
        reviewedAt: 'not-a-valid-date',
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    expect(await progressRepo.getByVocabularyId('vocab-es-hola')).toBeNull();
  });

  it('throws NotImplementedError when progress repository is not wired', async () => {
    const serviceWithoutProgress = new DefaultVocabularyService(vocabRepo);
    await expect(
      serviceWithoutProgress.recordVocabularyReview('vocab-es-hola', 'known'),
    ).rejects.toBeInstanceOf(NotImplementedError);
  });
});
