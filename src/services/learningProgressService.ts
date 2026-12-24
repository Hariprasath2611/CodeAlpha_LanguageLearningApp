import type {
  LanguageProgressSummary,
  LearningProgress,
  Lesson,
  ProgressStatus,
  UpsertLearningProgressInput,
} from '../models';
import type { LearningProgressRepository, LessonRepository } from '../repositories';
import { NotImplementedError, assertValidId } from '../utils';
import type { LearningProgressService } from './contracts';

/**
 * Service coordinating lesson and course progress persistence in SQLite.
 */
export class DefaultLearningProgressService implements LearningProgressService {
  constructor(
    private readonly repository?: LearningProgressRepository,
    private readonly lessonRepository?: LessonRepository,
  ) {}

  private requireRepository(): LearningProgressRepository {
    if (!this.repository) {
      throw new NotImplementedError('LearningProgressRepository');
    }
    return this.repository;
  }

  private requireLessonRepository(): LessonRepository {
    if (!this.lessonRepository) {
      throw new NotImplementedError('LessonRepository');
    }
    return this.lessonRepository;
  }

  async getLanguageProgress(languageId: string): Promise<LearningProgress[]> {
    return this.requireRepository().getByLanguageId(assertValidId(languageId, 'languageId'));
  }

  async getCourseProgress(courseId: string): Promise<LearningProgress[]> {
    return this.requireRepository().getByCourseId(assertValidId(courseId, 'courseId'));
  }

  async getLessonProgress(
    courseId: string,
    lessonId: string,
  ): Promise<LearningProgress | null> {
    return this.requireRepository().getByLesson(
      assertValidId(courseId, 'courseId'),
      assertValidId(lessonId, 'lessonId'),
    );
  }

  async getCourseLessonStatusMap(courseId: string): Promise<Record<string, ProgressStatus>> {
    const records = await this.getCourseProgress(courseId);
    const statusMap: Record<string, ProgressStatus> = {};

    for (const record of records) {
      if (record.lessonId && record.quizId === null) {
        statusMap[record.lessonId] = record.status;
      }
    }

    return statusMap;
  }

  async markLessonInProgress(
    languageId: string,
    courseId: string,
    lessonId: string,
  ): Promise<LearningProgress> {
    const validLanguageId = assertValidId(languageId, 'languageId');
    const validCourseId = assertValidId(courseId, 'courseId');
    const validLessonId = assertValidId(lessonId, 'lessonId');
    const repo = this.requireRepository();
    const existing = await repo.getByLesson(validCourseId, validLessonId);
    const timestamp = new Date().toISOString();

    // Never downgrade an already completed lesson back to in_progress.
    if (existing && existing.status === 'completed') {
      return repo.upsert({
        languageId: validLanguageId,
        courseId: validCourseId,
        lessonId: validLessonId,
        status: 'completed',
        score: existing.score,
        attempts: existing.attempts + 1,
        timeSpentSeconds: existing.timeSpentSeconds,
        lastStudiedAt: timestamp,
        completedAt: existing.completedAt ?? timestamp,
      });
    }

    return repo.upsert({
      languageId: validLanguageId,
      courseId: validCourseId,
      lessonId: validLessonId,
      status: 'in_progress',
      score: existing?.score ?? null,
      attempts: (existing?.attempts ?? 0) + 1,
      timeSpentSeconds: existing?.timeSpentSeconds ?? 0,
      lastStudiedAt: timestamp,
      completedAt: null,
    });
  }

  async markLessonCompleted(
    languageId: string,
    courseId: string,
    lessonId: string,
    timeSpentSeconds = 0,
  ): Promise<LearningProgress> {
    const validLanguageId = assertValidId(languageId, 'languageId');
    const validCourseId = assertValidId(courseId, 'courseId');
    const validLessonId = assertValidId(lessonId, 'lessonId');
    const repo = this.requireRepository();
    const existing = await repo.getByLesson(validCourseId, validLessonId);
    const timestamp = new Date().toISOString();

    const safeTimeDelta =
      Number.isFinite(timeSpentSeconds) && timeSpentSeconds > 0
        ? Math.floor(timeSpentSeconds)
        : 0;

    return repo.upsert({
      languageId: validLanguageId,
      courseId: validCourseId,
      lessonId: validLessonId,
      status: 'completed',
      score: existing?.score ?? null,
      attempts: Math.max(1, existing?.attempts ?? 1),
      timeSpentSeconds: (existing?.timeSpentSeconds ?? 0) + safeTimeDelta,
      lastStudiedAt: timestamp,
      completedAt: existing?.completedAt ?? timestamp,
    });
  }

  async getLastCompletedLesson(courseId: string): Promise<Lesson | null> {
    const validCourseId = assertValidId(courseId, 'courseId');
    const [lessons, statusMap] = await Promise.all([
      this.requireLessonRepository().getLessonsByCourse(validCourseId),
      this.getCourseLessonStatusMap(validCourseId),
    ]);

    for (let i = lessons.length - 1; i >= 0; i -= 1) {
      const lesson = lessons[i];
      if (lesson && statusMap[lesson.id] === 'completed') {
        return lesson;
      }
    }
    return null;
  }

  async getResumeLesson(courseId: string): Promise<Lesson | null> {
    const validCourseId = assertValidId(courseId, 'courseId');
    const [lessons, statusMap] = await Promise.all([
      this.requireLessonRepository().getLessonsByCourse(validCourseId),
      this.getCourseLessonStatusMap(validCourseId),
    ]);

    if (lessons.length === 0) {
      return null;
    }

    let lastCompletedIndex = -1;
    for (let i = 0; i < lessons.length; i += 1) {
      const lesson = lessons[i];
      if (lesson && statusMap[lesson.id] === 'completed') {
        lastCompletedIndex = i;
      }
    }

    for (let i = lastCompletedIndex + 1; i < lessons.length; i += 1) {
      const lesson = lessons[i];
      if (lesson && statusMap[lesson.id] !== 'completed') {
        return lesson;
      }
    }

    return lessons.find((lesson) => statusMap[lesson.id] !== 'completed') ?? null;
  }

  async recordProgress(input: UpsertLearningProgressInput): Promise<LearningProgress> {
    return this.requireRepository().upsert(input);
  }

  async getLanguageSummary(languageId: string): Promise<LanguageProgressSummary> {
    return this.requireRepository().getLanguageSummary(assertValidId(languageId, 'languageId'));
  }
}
