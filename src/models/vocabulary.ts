import type { Identifiable, IsoDateString, Nullable, Timestamped } from '../types';

export type PartOfSpeech =
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'adverb'
  | 'phrase'
  | 'pronoun'
  | 'preposition'
  | 'conjunction'
  | 'interjection'
  | 'number'
  | 'other';

export interface Vocabulary extends Identifiable, Timestamped {
  readonly languageId: string;
  readonly lessonId: Nullable<string>;
  readonly term: string;
  readonly translation: string;
  readonly pronunciation: Nullable<string>;
  readonly partOfSpeech: Nullable<PartOfSpeech>;
  readonly exampleSentence: Nullable<string>;
  readonly exampleTranslation: Nullable<string>;
  readonly difficultyScore: number;
}

export interface CreateVocabularyInput {
  readonly id?: string;
  readonly languageId: string;
  readonly lessonId?: Nullable<string>;
  readonly term: string;
  readonly translation: string;
  readonly pronunciation?: Nullable<string>;
  readonly partOfSpeech?: Nullable<PartOfSpeech>;
  readonly exampleSentence?: Nullable<string>;
  readonly exampleTranslation?: Nullable<string>;
  readonly difficultyScore?: number;
}

export interface UpdateVocabularyInput {
  readonly languageId?: string;
  readonly lessonId?: Nullable<string>;
  readonly term?: string;
  readonly translation?: string;
  readonly pronunciation?: Nullable<string>;
  readonly partOfSpeech?: Nullable<PartOfSpeech>;
  readonly exampleSentence?: Nullable<string>;
  readonly exampleTranslation?: Nullable<string>;
  readonly difficultyScore?: number;
}

export interface VocabularyFilterOptions {
  readonly languageId?: string;
  readonly courseId?: string;
  readonly lessonId?: string;
  readonly partOfSpeech?: PartOfSpeech;
  readonly maxDifficulty?: number;
  readonly searchQuery?: string;
}

export type VocabularyProgressStatus = 'known' | 'practice_again';

export interface VocabularyProgress extends Timestamped {
  readonly vocabularyId: string;
  readonly status: VocabularyProgressStatus;
  readonly reviewCount: number;
  readonly lastReviewedAt: IsoDateString;
}

export interface RecordVocabularyReviewInput {
  readonly vocabularyId: string;
  readonly status: VocabularyProgressStatus;
  readonly reviewedAt?: IsoDateString;
}

export interface VocabularyProgressSummary {
  readonly totalVocabulary: number;
  readonly reviewedCount: number;
  readonly knownCount: number;
  readonly practiceAgainCount: number;
  readonly unreviewedCount: number;
  readonly totalReviews: number;
}
