import type {
  LanguageProgressSummary,
  LearningProgress,
  UpsertLearningProgressInput,
} from '../models';
import type { LearningProgressRepository } from '../repositories';
import { NotImplementedError, assertValidId } from '../utils';
import type { LearningProgressService } from './contracts';

/**
 * Foundation service for learning progress tracking.
 * Full SQLite repository implementation will be wired in subsequent days.
 */
export class DefaultLearningProgressService implements LearningProgressService {
  constructor(private readonly repository?: LearningProgressRepository) {}

  private requireRepository(): LearningProgressRepository {
    if (!this.repository) {
      throw new NotImplementedError('LearningProgressRepository');
    }
    return this.repository;
  }

  async getLanguageProgress(languageId: string): Promise<LearningProgress[]> {
    return this.requireRepository().getByLanguageId(assertValidId(languageId, 'languageId'));
  }

  async getCourseProgress(courseId: string): Promise<LearningProgress[]> {
    return this.requireRepository().getByCourseId(assertValidId(courseId, 'courseId'));
  }

  async recordProgress(input: UpsertLearningProgressInput): Promise<LearningProgress> {
    return this.requireRepository().upsert(input);
  }

  async getLanguageSummary(languageId: string): Promise<LanguageProgressSummary> {
    return this.requireRepository().getLanguageSummary(assertValidId(languageId, 'languageId'));
  }
}
