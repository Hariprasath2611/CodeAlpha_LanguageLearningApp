import type { Identifiable, Timestamped } from '../types';
import type { DifficultyLevel } from './language';

export interface Course extends Identifiable, Timestamped {
  readonly languageId: string;
  readonly title: string;
  readonly description: string;
  readonly level: DifficultyLevel;
  readonly estimatedMinutes: number;
  readonly isPublished: boolean;
  readonly sortOrder: number;
}

export interface CreateCourseInput {
  readonly id?: string;
  readonly languageId: string;
  readonly title: string;
  readonly description?: string;
  readonly level: DifficultyLevel;
  readonly estimatedMinutes?: number;
  readonly isPublished?: boolean;
  readonly sortOrder?: number;
}
