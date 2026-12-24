import type { Identifiable, Nullable, Timestamped } from '../types';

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
  readonly lessonId?: string;
  readonly partOfSpeech?: PartOfSpeech;
  readonly maxDifficulty?: number;
  readonly searchQuery?: string;
}
