import type { Course, CreateCourseInput } from '../models';
import type { CourseRepository } from '../repositories';
import { NotImplementedError, assertValidId } from '../utils';
import type { CourseService } from './contracts';

/**
 * Foundation service for course management.
 * Full management, filtering, search, and activation operations are completed in the next step.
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
    return this.requireRepository().getCoursesByLanguage(assertValidId(languageId, 'languageId'));
  }

  async getCourseById(courseId: string): Promise<Course | null> {
    return this.requireRepository().getCourseById(assertValidId(courseId, 'courseId'));
  }

  async createCourse(input: CreateCourseInput): Promise<Course> {
    return this.requireRepository().createCourse(input);
  }

  async deleteCourse(courseId: string): Promise<boolean> {
    return this.requireRepository().deleteCourse(assertValidId(courseId, 'courseId'));
  }
}
