import type { Identifiable, Timestamped } from '../types';
import type { DifficultyLevel } from './language';

/**
 * Core course difficulty tiers exposed in discovery filters.
 * Existing schema also permits 'elementary' for backward compatibility.
 */
export type CourseLevel = 'beginner' | 'intermediate' | 'advanced';

export interface Course extends Identifiable, Timestamped {
  readonly languageId: string;
  readonly title: string;
  readonly description: string;
  readonly level: DifficultyLevel;
  readonly estimatedMinutes: number;
  readonly isPublished: boolean;
  readonly isActive: boolean;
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
  readonly isActive?: boolean;
  readonly sortOrder?: number;
}

export interface UpdateCourseInput {
  readonly languageId?: string;
  readonly title?: string;
  readonly description?: string;
  readonly level?: DifficultyLevel;
  readonly estimatedMinutes?: number;
  readonly isPublished?: boolean;
  readonly isActive?: boolean;
  readonly sortOrder?: number;
}

export interface CourseFilterOptions {
  readonly languageId?: string;
  readonly level?: DifficultyLevel;
  readonly includeInactive?: boolean;
  readonly searchQuery?: string;
}
