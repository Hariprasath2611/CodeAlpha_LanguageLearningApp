import type {
  CreateVocabularyInput,
  UpdateVocabularyInput,
  Vocabulary,
  VocabularyFilterOptions,
  VocabularyProgress,
  VocabularyProgressStatus,
  VocabularyProgressSummary,
} from '../models';
import type {
  LanguageRepository,
  LessonRepository,
  VocabularyProgressRepository,
  VocabularyRepository,
} from '../repositories';
import {
  InvalidLanguageError,
  NotFoundError,
  NotImplementedError,
  assertNonEmptyString,
  assertValidId,
  logger,
} from '../utils';
import type { VocabularyService } from './contracts';

/**
 * Production vocabulary management service backed by VocabularyRepository
 * and optional VocabularyProgressRepository for persistent flashcard reviews.
 */
export class DefaultVocabularyService implements VocabularyService {
  constructor(
    private readonly repository?: VocabularyRepository,
    private readonly languageRepository?: LanguageRepository,
    private readonly lessonRepository?: LessonRepository,
    private readonly progressRepository?: VocabularyProgressRepository,
  ) {}

  private requireRepository(): VocabularyRepository {
    if (!this.repository) {
      throw new NotImplementedError('VocabularyRepository');
    }
    return this.repository;
  }

  private requireProgressRepository(): VocabularyProgressRepository {
    if (!this.progressRepository) {
      throw new NotImplementedError('VocabularyProgressRepository');
    }
    return this.progressRepository;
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

  private async ensureLessonExists(lessonId: string): Promise<void> {
    if (!this.lessonRepository) {
      return;
    }
    const exists = await this.lessonRepository.lessonExists(lessonId);
    if (!exists) {
      throw new NotFoundError(`Lesson "${lessonId}" does not exist.`, { lessonId });
    }
  }

  async listVocabularyForLanguage(
    languageId: string,
    options?: Omit<VocabularyFilterOptions, 'languageId'>,
  ): Promise<Vocabulary[]> {
    const validLanguageId = assertValidId(languageId, 'languageId');
    return options !== undefined
      ? this.requireRepository().getVocabularyByLanguage(validLanguageId, options)
      : this.requireRepository().getVocabularyByLanguage(validLanguageId);
  }

  async listVocabularyForCourse(
    courseId: string,
    options?: Omit<VocabularyFilterOptions, 'courseId'>,
  ): Promise<Vocabulary[]> {
    const validCourseId = assertValidId(courseId, 'courseId');
    return options !== undefined
      ? this.requireRepository().getVocabularyByCourse(validCourseId, options)
      : this.requireRepository().getVocabularyByCourse(validCourseId);
  }

  async listVocabularyForLesson(lessonId: string): Promise<Vocabulary[]> {
    return this.requireRepository().getVocabularyByLesson(assertValidId(lessonId, 'lessonId'));
  }

  async listAllVocabulary(options?: VocabularyFilterOptions): Promise<Vocabulary[]> {
    return options !== undefined
      ? this.requireRepository().getAllVocabulary(options)
      : this.requireRepository().getAllVocabulary();
  }

  async discoverVocabulary(options: VocabularyFilterOptions = {}): Promise<Vocabulary[]> {
    return this.requireRepository().getAllVocabulary(options);
  }

  async searchVocabulary(
    query: string,
    options?: Omit<VocabularyFilterOptions, 'searchQuery'>,
  ): Promise<Vocabulary[]> {
    const normalized = typeof query === 'string' ? query.trim() : '';
    return options !== undefined
      ? this.requireRepository().searchVocabulary(normalized, options)
      : this.requireRepository().searchVocabulary(normalized);
  }

  async getRandomVocabulary(
    limit: number,
    options?: VocabularyFilterOptions,
  ): Promise<Vocabulary[]> {
    return options !== undefined
      ? this.requireRepository().getRandomVocabulary(limit, options)
      : this.requireRepository().getRandomVocabulary(limit);
  }

  async getVocabularyById(vocabularyId: string): Promise<Vocabulary | null> {
    if (typeof vocabularyId !== 'string' || vocabularyId.trim().length === 0) {
      return null;
    }
    return this.requireRepository().getVocabularyById(vocabularyId.trim());
  }

  async getVocabularyCount(options?: VocabularyFilterOptions): Promise<number> {
    return options !== undefined
      ? this.requireRepository().getVocabularyCount(options)
      : this.requireRepository().getVocabularyCount();
  }

  async vocabularyExists(vocabularyId: string): Promise<boolean> {
    if (typeof vocabularyId !== 'string' || vocabularyId.trim().length === 0) {
      return false;
    }
    return this.requireRepository().vocabularyExists(vocabularyId.trim());
  }

  async createVocabulary(input: CreateVocabularyInput): Promise<Vocabulary> {
    const languageId = assertValidId(input.languageId, 'languageId');
    assertNonEmptyString(input.term, 'term');
    assertNonEmptyString(input.translation, 'translation');
    await this.ensureLanguageExists(languageId);

    if (input.lessonId !== undefined && input.lessonId !== null) {
      await this.ensureLessonExists(assertValidId(input.lessonId, 'lessonId'));
    }

    const created = await this.requireRepository().createVocabulary({
      ...input,
      languageId,
    });
    logger.info('Vocabulary created', {
      vocabularyId: created.id,
      languageId: created.languageId,
    });
    return created;
  }

  async updateVocabulary(
    vocabularyId: string,
    input: UpdateVocabularyInput,
  ): Promise<Vocabulary> {
    const validId = assertValidId(vocabularyId, 'vocabularyId');
    if (input.languageId !== undefined) {
      await this.ensureLanguageExists(assertValidId(input.languageId, 'languageId'));
    }
    if (input.lessonId !== undefined && input.lessonId !== null) {
      await this.ensureLessonExists(assertValidId(input.lessonId, 'lessonId'));
    }

    const updated = await this.requireRepository().updateVocabulary(validId, input);
    logger.info('Vocabulary updated', { vocabularyId: updated.id });
    return updated;
  }

  async deleteVocabulary(vocabularyId: string): Promise<boolean> {
    const validId = assertValidId(vocabularyId, 'vocabularyId');
    const deleted = await this.requireRepository().deleteVocabulary(validId);
    if (deleted) {
      logger.info('Vocabulary deleted', { vocabularyId: validId });
    }
    return deleted;
  }

  async recordVocabularyReview(
    vocabularyId: string,
    status: VocabularyProgressStatus,
  ): Promise<VocabularyProgress> {
    const validId = assertValidId(vocabularyId, 'vocabularyId');
    const exists = await this.requireRepository().vocabularyExists(validId);
    if (!exists) {
      throw new NotFoundError(`Vocabulary "${validId}" does not exist.`, {
        vocabularyId: validId,
      });
    }
    return this.requireProgressRepository().recordReview({
      vocabularyId: validId,
      status,
    });
  }

  async getVocabularyProgress(vocabularyId: string): Promise<VocabularyProgress | null> {
    if (typeof vocabularyId !== 'string' || vocabularyId.trim().length === 0) {
      return null;
    }
    return this.requireProgressRepository().getByVocabularyId(vocabularyId.trim());
  }

  async getVocabularyProgressMap(
    options: { languageId?: string; courseId?: string; lessonId?: string } = {},
  ): Promise<Record<string, VocabularyProgress>> {
    const repo = this.requireProgressRepository();
    const records = options.lessonId
      ? await repo.getByLessonId(options.lessonId)
      : options.courseId
        ? await repo.getByCourseId(options.courseId)
        : options.languageId
          ? await repo.getByLanguageId(options.languageId)
          : await repo.getAll();

    const map: Record<string, VocabularyProgress> = {};
    for (const record of records) {
      map[record.vocabularyId] = record;
    }
    return map;
  }

  async getVocabularyProgressSummary(
    options: { languageId?: string; courseId?: string; lessonId?: string } = {},
  ): Promise<VocabularyProgressSummary> {
    return this.requireProgressRepository().getSummary(options);
  }
}
