import type { Identifiable, Timestamped } from '../types';

export type LanguageDirection = 'ltr' | 'rtl';

export type DifficultyLevel = 'beginner' | 'elementary' | 'intermediate' | 'advanced';

/**
 * ISO 639 / BCP-47 normalized lowercase language code (e.g. "es", "fr", "pt-br").
 */
export type LanguageCode = string;

export interface Language extends Identifiable, Timestamped {
  readonly code: LanguageCode;
  readonly name: string;
  readonly nativeName: string;
  readonly flagEmoji: string;
  readonly direction: LanguageDirection;
  readonly description: string;
  readonly isActive: boolean;
  readonly sortOrder: number;
}

export interface CreateLanguageInput {
  readonly id?: string;
  readonly code: LanguageCode;
  readonly name: string;
  readonly nativeName: string;
  readonly flagEmoji?: string;
  readonly direction?: LanguageDirection;
  readonly description?: string;
  readonly isActive?: boolean;
  readonly sortOrder?: number;
}

export interface UpdateLanguageInput {
  readonly code?: LanguageCode;
  readonly name?: string;
  readonly nativeName?: string;
  readonly flagEmoji?: string;
  readonly direction?: LanguageDirection;
  readonly description?: string;
  readonly isActive?: boolean;
  readonly sortOrder?: number;
}
