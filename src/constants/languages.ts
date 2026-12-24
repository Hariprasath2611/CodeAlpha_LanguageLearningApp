import type { CreateLanguageInput } from '../models';

/**
 * Starter learning languages seeded on initial app launch for development and onboarding.
 */
export const DEFAULT_LANGUAGES: readonly Required<
  Pick<
    CreateLanguageInput,
    'id' | 'code' | 'name' | 'nativeName' | 'flagEmoji' | 'direction' | 'description' | 'isActive' | 'sortOrder'
  >
>[] = [
  {
    id: 'lang-es',
    code: 'es',
    name: 'Spanish',
    nativeName: 'Español',
    flagEmoji: '🇪🇸',
    direction: 'ltr',
    description: 'Build everyday conversation, travel, and grammar fluency in Spanish.',
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'lang-fr',
    code: 'fr',
    name: 'French',
    nativeName: 'Français',
    flagEmoji: '🇫🇷',
    direction: 'ltr',
    description: 'Master essential pronunciation, core vocabulary, and French sentence structure.',
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'lang-de',
    code: 'de',
    name: 'German',
    nativeName: 'Deutsch',
    flagEmoji: '🇩🇪',
    direction: 'ltr',
    description: 'Learn practical German phrases, everyday grammar, and reading comprehension.',
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 'lang-ja',
    code: 'ja',
    name: 'Japanese',
    nativeName: '日本語',
    flagEmoji: '🇯🇵',
    direction: 'ltr',
    description: 'Start with polite expressions, key vocabulary, and structured Japanese basics.',
    isActive: true,
    sortOrder: 4,
  },
  {
    id: 'lang-hi',
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    flagEmoji: '🇮🇳',
    direction: 'ltr',
    description: 'Develop spoken confidence with common Hindi greetings and core vocabulary.',
    isActive: true,
    sortOrder: 5,
  },
  {
    id: 'lang-ar',
    code: 'ar',
    name: 'Arabic',
    nativeName: 'العربية',
    flagEmoji: '🇸🇦',
    direction: 'rtl',
    description: 'Explore foundational Arabic phrases, reading direction, and everyday expressions.',
    isActive: true,
    sortOrder: 6,
  },
] as const;

export const DEFAULT_USER_SETTINGS = {
  id: 1,
  selectedLanguageId: null,
  dailyGoalMinutes: 15,
  preferredDifficulty: 'beginner' as const,
  reminderEnabled: false,
  notificationsEnabled: true,
  soundEffectsEnabled: true,
  themePreference: 'system' as const,
  textScalePreference: 'normal' as const,
} as const;
