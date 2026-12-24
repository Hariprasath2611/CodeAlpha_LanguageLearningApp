import type { Identifiable, IsoDateString, Nullable, Timestamped } from '../types';

export type ProgressStatus = 'not_started' | 'in_progress' | 'completed';

export interface LearningProgress extends Identifiable, Timestamped {
  readonly languageId: string;
  readonly courseId: string;
  readonly lessonId: Nullable<string>;
  readonly quizId: Nullable<string>;
  readonly status: ProgressStatus;
  readonly score: Nullable<number>;
  readonly attempts: number;
  readonly timeSpentSeconds: number;
  readonly lastStudiedAt: Nullable<IsoDateString>;
  readonly completedAt: Nullable<IsoDateString>;
}

export interface UpsertLearningProgressInput {
  readonly id?: string;
  readonly languageId: string;
  readonly courseId: string;
  readonly lessonId?: Nullable<string>;
  readonly quizId?: Nullable<string>;
  readonly status: ProgressStatus;
  readonly score?: Nullable<number>;
  readonly attempts?: number;
  readonly timeSpentSeconds?: number;
  readonly lastStudiedAt?: Nullable<IsoDateString>;
  readonly completedAt?: Nullable<IsoDateString>;
}

export interface LanguageProgressSummary {
  readonly languageId: string;
  readonly totalCourses: number;
  readonly completedCourses: number;
  readonly totalLessons: number;
  readonly completedLessons: number;
  readonly averageQuizScore: Nullable<number>;
  readonly totalTimeSpentSeconds: number;
}
