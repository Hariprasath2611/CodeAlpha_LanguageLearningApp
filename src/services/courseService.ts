import type {
  Course,
  CourseFilterOptions,
  CreateCourseInput,
  DifficultyLevel,
  UpdateCourseInput,
} from '../models';
import type { CourseRepository, LanguageRepository } from '../repositories';
import {
  InvalidLanguageError,
  NotFoundError,
  NotImplementedError,
  assertNonEmptyString,
  assertValidId,
  logger,
} from '../utils';
import type { CourseService } from './contracts';

/**
 * Production course management service backed by CourseRepository.
 * Optionally validates target language existence when a LanguageRepository is provided.
 */
export class DefaultCourseService implements CourseService {
  constructor(
    private readonly repository?: CourseRepository,
    private readonly languageRepository?: LanguageRepository,
  ) {}

  private requireRepository(): CourseRepository {
    if (!this.repository) {
      throw new NotImplementedError('CourseRepository');
    }
    return this.repository;
  }

  private async ensureLanguageExists(languageId: string): Promise<void> {
    if (!this.languageRepository) {
      return;
    }
    const exists = await this.languageRepository.exists(languageId);
    if (!exists) {
      throw new InvalidLanguageError(`Language "${languageId}" does not exist.`, {
        languageId,
      });
    }
  }

  async listCoursesForLanguage(
    languageId: string,
    options?: Pick<CourseFilterOptions, 'includeInactive'>,
  ): Promise<Course[]> {
    const validLanguageId = assertValidId(languageId, 'languageId');
    return options !== undefined
      ? this.requireRepository().getCoursesByLanguage(validLanguageId, options)
      : this.requireRepository().getCoursesByLanguage(validLanguageId);
  }

  async listAllCourses(options?: Pick<CourseFilterOptions, 'includeInactive'>): Promise<Course[]> {
    return this.requireRepository().getAllCourses(options);
  }

  async listActiveCourses(languageId?: string): Promise<Course[]> {
    const validLanguageId =
      languageId !== undefined ? assertValidId(languageId, 'languageId') : undefined;
    return this.requireRepository().getActiveCourses(validLanguageId);
  }

  async listCoursesByLevel(
    level: DifficultyLevel,
    options?: Omit<CourseFilterOptions, 'level'>,
  ): Promise<Course[]> {
    return this.requireRepository().getCoursesByLevel(level, options);
  }

  async searchCourses(
    query: string,
    options?: Omit<CourseFilterOptions, 'searchQuery'>,
  ): Promise<Course[]> {
    const normalized = typeof query === 'string' ? query.trim() : '';
    return this.requireRepository().searchCourses(normalized, options);
  }

  /**
   * Combined course discovery query supporting language filtering, difficulty filtering,
   * active-status filtering, and text search. Always returns an empty array when no match exists.
   */
  async discoverCourses(options: CourseFilterOptions = {}): Promise<Course[]> {
    const repo = this.requireRepository();
    const trimmedQuery =
      typeof options.searchQuery === 'string' ? options.searchQuery.trim() : '';

    if (trimmedQuery.length > 0) {
      return repo.searchCourses(trimmedQuery, {
        languageId: options.languageId,
        level: options.level,
        includeInactive: options.includeInactive,
      });
    }

    if (options.level !== undefined) {
      return repo.getCoursesByLevel(options.level, {
        languageId: options.languageId,
        includeInactive: options.includeInactive,
      });
    }

    if (options.languageId !== undefined) {
      return repo.getCoursesByLanguage(options.languageId, {
        includeInactive: options.includeInactive,
      });
    }

    return options.includeInactive
      ? repo.getAllCourses({ includeInactive: true })
      : repo.getActiveCourses();
  }

  async getCourseById(courseId: string): Promise<Course | null> {
    if (typeof courseId !== 'string' || courseId.trim().length === 0) {
      return null;
    }
    return this.requireRepository().getCourseById(courseId.trim());
  }

  async courseExists(courseId: string): Promise<boolean> {
    if (typeof courseId !== 'string' || courseId.trim().length === 0) {
      return false;
    }
    return this.requireRepository().courseExists(courseId.trim());
  }

  async createCourse(input: CreateCourseInput): Promise<Course> {
    const languageId = assertValidId(input.languageId, 'languageId');
    assertNonEmptyString(input.title, 'title');
    await this.ensureLanguageExists(languageId);

    const created = await this.requireRepository().createCourse({
      ...input,
      languageId,
    });
    logger.info('Course created', { courseId: created.id, languageId: created.languageId });
    return created;
  }

  async updateCourse(courseId: string, input: UpdateCourseInput): Promise<Course> {
    const validId = assertValidId(courseId, 'courseId');
    if (input.languageId !== undefined) {
      await this.ensureLanguageExists(assertValidId(input.languageId, 'languageId'));
    }

    const updated = await this.requireRepository().updateCourse(validId, input);
    logger.info('Course updated', { courseId: updated.id });
    return updated;
  }

  async activateCourse(courseId: string): Promise<Course> {
    const validId = assertValidId(courseId, 'courseId');
    const existing = await this.requireRepository().getCourseById(validId);
    if (!existing) {
      throw new NotFoundError(`Course "${validId}" was not found.`, { courseId: validId });
    }
    if (existing.isActive) {
      return existing;
    }
    return this.requireRepository().updateCourse(validId, { isActive: true });
  }

  async deactivateCourse(courseId: string): Promise<Course> {
    const validId = assertValidId(courseId, 'courseId');
    const existing = await this.requireRepository().getCourseById(validId);
    if (!existing) {
      throw new NotFoundError(`Course "${validId}" was not found.`, { courseId: validId });
    }
    if (!existing.isActive) {
      return existing;
    }
    return this.requireRepository().updateCourse(validId, { isActive: false });
  }

  async deleteCourse(courseId: string): Promise<boolean> {
    const validId = assertValidId(courseId, 'courseId');
    const deleted = await this.requireRepository().deleteCourse(validId);
    if (deleted) {
      logger.info('Course deleted', { courseId: validId });
    }
    return deleted;
  }
}
