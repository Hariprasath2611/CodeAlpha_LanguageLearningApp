import type { Identifiable, Nullable, Timestamped } from '../types';
import type { DifficultyLevel } from './language';

export type LessonType = 'vocabulary' | 'grammar' | 'reading' | 'listening' | 'conversation';

export interface Lesson extends Identifiable, Timestamped {
  readonly courseId: string;
  readonly title: string;
  readonly description: string;
  readonly content: Nullable<string>;
  readonly lessonNumber: number;
  readonly lessonType: LessonType;
  readonly level: DifficultyLevel;
  readonly estimatedMinutes: number;
  readonly isPublished: boolean;
  readonly sortOrder: number;
}

export interface CreateLessonInput {
  readonly id?: string;
  readonly courseId: string;
  readonly title: string;
  readonly description?: string;
  readonly content?: Nullable<string>;
  readonly lessonNumber?: number;
  readonly lessonType?: LessonType;
  readonly level?: DifficultyLevel;
  readonly estimatedMinutes?: number;
  readonly isPublished?: boolean;
  readonly sortOrder?: number;
}

export interface UpdateLessonInput {
  readonly courseId?: string;
  readonly title?: string;
  readonly description?: string;
  readonly content?: Nullable<string>;
  readonly lessonNumber?: number;
  readonly lessonType?: LessonType;
  readonly level?: DifficultyLevel;
  readonly estimatedMinutes?: number;
  readonly isPublished?: boolean;
  readonly sortOrder?: number;
}

export interface LessonFilterOptions {
  readonly includeUnpublished?: boolean;
}
