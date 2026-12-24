import type { CreateVocabularyInput, Vocabulary } from '../models';
import type { VocabularyRepository } from '../repositories';
import { NotImplementedError, assertValidId } from '../utils';
import type { VocabularyService } from './contracts';

/**
 * Foundation service for vocabulary management.
 * Full SQLite repository implementation will be wired in subsequent days.
 */
export class DefaultVocabularyService implements VocabularyService {
  constructor(private readonly repository?: VocabularyRepository) {}

  private requireRepository(): VocabularyRepository {
    if (!this.repository) {
      throw new NotImplementedError('VocabularyRepository');
    }
    return this.repository;
  }

  async listVocabularyForLanguage(languageId: string): Promise<Vocabulary[]> {
    return this.requireRepository().getByLanguageId(assertValidId(languageId, 'languageId'));
  }

  async listVocabularyForLesson(lessonId: string): Promise<Vocabulary[]> {
    return this.requireRepository().getByLessonId(assertValidId(lessonId, 'lessonId'));
  }

  async getVocabularyById(vocabularyId: string): Promise<Vocabulary | null> {
    return this.requireRepository().getById(assertValidId(vocabularyId, 'vocabularyId'));
  }

  async createVocabulary(input: CreateVocabularyInput): Promise<Vocabulary> {
    return this.requireRepository().create(input);
  }

  async deleteVocabulary(vocabularyId: string): Promise<boolean> {
    return this.requireRepository().delete(assertValidId(vocabularyId, 'vocabularyId'));
  }
}
