import type {
  CreateLessonInput,
  Lesson,
  LessonFilterOptions,
  UpdateLessonInput,
} from '../models';
import type { CourseRepository, LessonRepository } from '../repositories';
import {
  NotFoundError,
  NotImplementedError,
  assertNonEmptyString,
  assertValidId,
  logger,
} from '../utils';
import type { LessonService } from './contracts';

/**
 * Production lesson management service backed by LessonRepository.
 * Optionally validates parent course existence when a CourseRepository is provided.
 */
export class DefaultLessonService implements LessonService {
  constructor(
    private readonly repository?: LessonRepository,
    private readonly courseRepository?: CourseRepository,
  ) {}

  private requireRepository(): LessonRepository {
    if (!this.repository) {
      throw new NotImplementedError('LessonRepository');
    }
    return this.repository;
  }

  private async ensureCourseExists(courseId: string): Promise<void> {
    if (!this.courseRepository) {
      return;
    }
    const exists = await this.courseRepository.courseExists(courseId);
    if (!exists) {
      throw new NotFoundError(`Course "${courseId}" does not exist.`, { courseId });
    }
  }

  async listLessonsForCourse(
    courseId: string,
    options?: LessonFilterOptions,
  ): Promise<Lesson[]> {
    const validCourseId = assertValidId(courseId, 'courseId');
    return options !== undefined
      ? this.requireRepository().getLessonsByCourse(validCourseId, options)
      : this.requireRepository().getLessonsByCourse(validCourseId);
  }

  async listAllLessons(options?: LessonFilterOptions): Promise<Lesson[]> {
    return options !== undefined
      ? this.requireRepository().getAllLessons(options)
      : this.requireRepository().getAllLessons();
  }

  async getLessonById(lessonId: string): Promise<Lesson | null> {
    if (typeof lessonId !== 'string' || lessonId.trim().length === 0) {
      return null;
    }
    return this.requireRepository().getLessonById(lessonId.trim());
  }

  async getLessonCount(courseId: string, options?: LessonFilterOptions): Promise<number> {
    const validCourseId = assertValidId(courseId, 'courseId');
    return options !== undefined
      ? this.requireRepository().getLessonCount(validCourseId, options)
      : this.requireRepository().getLessonCount(validCourseId);
  }

  async lessonExists(lessonId: string): Promise<boolean> {
    if (typeof lessonId !== 'string' || lessonId.trim().length === 0) {
      return false;
    }
    return this.requireRepository().lessonExists(lessonId.trim());
  }

  async getNextLesson(
    lessonId: string,
    options?: LessonFilterOptions,
  ): Promise<Lesson | null> {
    if (typeof lessonId !== 'string' || lessonId.trim().length === 0) {
      return null;
    }
    return options !== undefined
      ? this.requireRepository().getNextLesson(lessonId.trim(), options)
      : this.requireRepository().getNextLesson(lessonId.trim());
  }

  async getPreviousLesson(
    lessonId: string,
    options?: LessonFilterOptions,
  ): Promise<Lesson | null> {
    if (typeof lessonId !== 'string' || lessonId.trim().length === 0) {
      return null;
    }
    return options !== undefined
      ? this.requireRepository().getPreviousLesson(lessonId.trim(), options)
      : this.requireRepository().getPreviousLesson(lessonId.trim());
  }

  async createLesson(input: CreateLessonInput): Promise<Lesson> {
    const courseId = assertValidId(input.courseId, 'courseId');
    assertNonEmptyString(input.title, 'title');
    await this.ensureCourseExists(courseId);

    const created = await this.requireRepository().createLesson({
      ...input,
      courseId,
    });
    logger.info('Lesson created', { lessonId: created.id, courseId: created.courseId });
    return created;
  }

  async updateLesson(lessonId: string, input: UpdateLessonInput): Promise<Lesson> {
    const validId = assertValidId(lessonId, 'lessonId');
    if (input.courseId !== undefined) {
      await this.ensureCourseExists(assertValidId(input.courseId, 'courseId'));
    }

    const updated = await this.requireRepository().updateLesson(validId, input);
    logger.info('Lesson updated', { lessonId: updated.id });
    return updated;
  }

  async deleteLesson(lessonId: string): Promise<boolean> {
    const validId = assertValidId(lessonId, 'lessonId');
    const deleted = await this.requireRepository().deleteLesson(validId);
    if (deleted) {
      logger.info('Lesson deleted', { lessonId: validId });
    }
    return deleted;
  }

  async reorderLessons(
    courseId: string,
    orderedLessonIds: readonly string[],
  ): Promise<Lesson[]> {
    const validCourseId = assertValidId(courseId, 'courseId');
    await this.ensureCourseExists(validCourseId);
    const reordered = await this.requireRepository().reorderLessons(
      validCourseId,
      orderedLessonIds,
    );
    logger.info('Lessons reordered', { courseId: validCourseId, count: reordered.length });
    return reordered;
  }
}
