import type { Course, CreateCourseInput } from '../models';
import type { CourseRepository } from '../repositories';
import { NotImplementedError, assertValidId } from '../utils';
import type { CourseService } from './contracts';

/**
 * Foundation service for course management.
 * Full SQLite repository implementation will be wired in subsequent days.
 */
export class DefaultCourseService implements CourseService {
  constructor(private readonly repository?: CourseRepository) {}

  private requireRepository(): CourseRepository {
    if (!this.repository) {
      throw new NotImplementedError('CourseRepository');
    }
    return this.repository;
  }

  async listCoursesForLanguage(languageId: string): Promise<Course[]> {
    return this.requireRepository().getByLanguageId(assertValidId(languageId, 'languageId'));
  }

  async getCourseById(courseId: string): Promise<Course | null> {
    return this.requireRepository().getById(assertValidId(courseId, 'courseId'));
  }

  async createCourse(input: CreateCourseInput): Promise<Course> {
    return this.requireRepository().create(input);
  }

  async deleteCourse(courseId: string): Promise<boolean> {
    return this.requireRepository().delete(assertValidId(courseId, 'courseId'));
  }
}
