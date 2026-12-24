import type { CreateLessonInput, Lesson } from '../models';
import type { LessonRepository } from '../repositories';
import { NotImplementedError, assertValidId } from '../utils';
import type { LessonService } from './contracts';

/**
 * Foundation service for lesson management.
 * Full SQLite repository implementation will be wired in subsequent days.
 */
export class DefaultLessonService implements LessonService {
  constructor(private readonly repository?: LessonRepository) {}

  private requireRepository(): LessonRepository {
    if (!this.repository) {
      throw new NotImplementedError('LessonRepository');
    }
    return this.repository;
  }

  async listLessonsForCourse(courseId: string): Promise<Lesson[]> {
    return this.requireRepository().getByCourseId(assertValidId(courseId, 'courseId'));
  }

  async getLessonById(lessonId: string): Promise<Lesson | null> {
    return this.requireRepository().getById(assertValidId(lessonId, 'lessonId'));
  }

  async createLesson(input: CreateLessonInput): Promise<Lesson> {
    return this.requireRepository().create(input);
  }

  async deleteLesson(lessonId: string): Promise<boolean> {
    return this.requireRepository().delete(assertValidId(lessonId, 'lessonId'));
  }
}
