import type { CreateVocabularyInput, Vocabulary } from '../models';
import type { VocabularyRepository } from '../repositories';
import { NotImplementedError, assertValidId } from '../utils';
import type { VocabularyService } from './contracts';

/**
 * Foundation service for vocabulary management.
 * Full management, filtering, search, and practice deck operations are completed in the next step.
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
    return this.requireRepository().getVocabularyByLanguage(
      assertValidId(languageId, 'languageId'),
    );
  }

  async listVocabularyForLesson(lessonId: string): Promise<Vocabulary[]> {
    return this.requireRepository().getVocabularyByLesson(assertValidId(lessonId, 'lessonId'));
  }

  async getVocabularyById(vocabularyId: string): Promise<Vocabulary | null> {
    return this.requireRepository().getVocabularyById(
      assertValidId(vocabularyId, 'vocabularyId'),
    );
  }

  async createVocabulary(input: CreateVocabularyInput): Promise<Vocabulary> {
    return this.requireRepository().createVocabulary(input);
  }

  async deleteVocabulary(vocabularyId: string): Promise<boolean> {
    return this.requireRepository().deleteVocabulary(
      assertValidId(vocabularyId, 'vocabularyId'),
    );
  }
}
