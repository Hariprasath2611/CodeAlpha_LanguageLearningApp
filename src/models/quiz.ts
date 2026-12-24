import type { Identifiable, Nullable, Timestamped } from '../types';

export type QuizQuestionType = 'multiple_choice' | 'translation' | 'fill_blank' | 'matching';

export interface Quiz extends Identifiable, Timestamped {
  readonly courseId: string;
  readonly lessonId: Nullable<string>;
  readonly title: string;
  readonly description: string;
  readonly passingScore: number;
  readonly sortOrder: number;
}

export interface CreateQuizInput {
  readonly id?: string;
  readonly courseId: string;
  readonly lessonId?: Nullable<string>;
  readonly title: string;
  readonly description?: string;
  readonly passingScore?: number;
  readonly sortOrder?: number;
}

export interface QuizQuestion extends Identifiable, Timestamped {
  readonly quizId: string;
  readonly questionType: QuizQuestionType;
  readonly prompt: string;
  readonly options: readonly string[];
  readonly correctAnswer: string;
  readonly explanation: Nullable<string>;
  readonly points: number;
  readonly sortOrder: number;
}

export interface CreateQuizQuestionInput {
  readonly id?: string;
  readonly quizId: string;
  readonly questionType: QuizQuestionType;
  readonly prompt: string;
  readonly options?: readonly string[];
  readonly correctAnswer: string;
  readonly explanation?: Nullable<string>;
  readonly points?: number;
  readonly sortOrder?: number;
}
