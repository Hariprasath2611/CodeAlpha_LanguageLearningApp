import type { Identifiable, Nullable, Timestamped } from '../types';

export type LessonType = 'vocabulary' | 'grammar' | 'reading' | 'listening' | 'conversation';

export interface Lesson extends Identifiable, Timestamped {
  readonly courseId: string;
  readonly title: string;
  readonly summary: string;
  readonly content: Nullable<string>;
  readonly lessonType: LessonType;
  readonly estimatedMinutes: number;
  readonly sortOrder: number;
}

export interface CreateLessonInput {
  readonly id?: string;
  readonly courseId: string;
  readonly title: string;
  readonly summary?: string;
  readonly content?: Nullable<string>;
  readonly lessonType?: LessonType;
  readonly estimatedMinutes?: number;
  readonly sortOrder?: number;
}
