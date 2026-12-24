import type { CreateCourseInput } from '../models';

/**
 * Development-only sample courses spanning beginner, intermediate, and advanced levels
 * across all starter languages. Kept separate from production defaults so callers can
 * opt out during production bootstrapping or isolated unit tests.
 */
export const DEVELOPMENT_SAMPLE_COURSES: readonly Required<
  Pick<
    CreateCourseInput,
    | 'id'
    | 'languageId'
    | 'title'
    | 'description'
    | 'level'
    | 'estimatedMinutes'
    | 'isPublished'
    | 'isActive'
    | 'sortOrder'
  >
>[] = [
  // Spanish
  {
    id: 'course-es-foundations',
    languageId: 'lang-es',
    title: 'Spanish Essentials',
    description: 'Master greetings, introductions, numbers, and everyday phrases for quick confidence.',
    level: 'beginner',
    estimatedMinutes: 120,
    isPublished: true,
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'course-es-travel',
    languageId: 'lang-es',
    title: 'Everyday Conversation & Travel',
    description: 'Practice ordering food, asking for directions, booking hotels, and handling daily dialogues.',
    level: 'intermediate',
    estimatedMinutes: 180,
    isPublished: true,
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'course-es-fluency',
    languageId: 'lang-es',
    title: 'Spanish Nuances & Idioms',
    description: 'Refine subjunctive mood, regional expressions, and fast-paced native discussions.',
    level: 'advanced',
    estimatedMinutes: 240,
    isPublished: true,
    isActive: true,
    sortOrder: 3,
  },
  // French
  {
    id: 'course-fr-foundations',
    languageId: 'lang-fr',
    title: 'French Basics & Pronunciation',
    description: 'Build clear nasal vowels, polite expressions, and essential present-tense sentences.',
    level: 'beginner',
    estimatedMinutes: 135,
    isPublished: true,
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'course-fr-culture',
    languageId: 'lang-fr',
    title: 'Café Conversations',
    description: 'Navigate restaurants, transit, shopping, and casual social exchanges in French.',
    level: 'intermediate',
    estimatedMinutes: 190,
    isPublished: true,
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'course-fr-fluency',
    languageId: 'lang-fr',
    title: 'Advanced French Expression',
    description: 'Discuss current events, literature, and persuasive arguments with natural phrasing.',
    level: 'advanced',
    estimatedMinutes: 250,
    isPublished: true,
    isActive: true,
    sortOrder: 3,
  },
  // German
  {
    id: 'course-de-foundations',
    languageId: 'lang-de',
    title: 'German Starter Guide',
    description: 'Learn core vocabulary, noun genders, greetings, and simple sentence word order.',
    level: 'beginner',
    estimatedMinutes: 140,
    isPublished: true,
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'course-de-daily',
    languageId: 'lang-de',
    title: 'Daily Life in German',
    description: 'Handle workplace introductions, appointments, and practical travel scenarios.',
    level: 'intermediate',
    estimatedMinutes: 200,
    isPublished: true,
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'course-de-fluency',
    languageId: 'lang-de',
    title: 'Precision German & Grammar',
    description: 'Strengthen complex clauses, formal correspondence, and nuanced vocabulary.',
    level: 'advanced',
    estimatedMinutes: 260,
    isPublished: true,
    isActive: true,
    sortOrder: 3,
  },
  // Japanese
  {
    id: 'course-ja-foundations',
    languageId: 'lang-ja',
    title: 'Japanese First Steps',
    description: 'Start speaking politely with greetings, self-introductions, and core daily expressions.',
    level: 'beginner',
    estimatedMinutes: 150,
    isPublished: true,
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'course-ja-travel',
    languageId: 'lang-ja',
    title: 'Travel & City Life in Japan',
    description: 'Order ramen, navigate train stations, shop smoothly, and understand polite requests.',
    level: 'intermediate',
    estimatedMinutes: 210,
    isPublished: true,
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'course-ja-fluency',
    languageId: 'lang-ja',
    title: 'Natural Japanese & Keigo',
    description: 'Master honorific forms, conversational nuances, and reading longer real-world texts.',
    level: 'advanced',
    estimatedMinutes: 280,
    isPublished: true,
    isActive: true,
    sortOrder: 3,
  },
  // Hindi
  {
    id: 'course-hi-foundations',
    languageId: 'lang-hi',
    title: 'Spoken Hindi Basics',
    description: 'Learn respectful greetings, family words, numbers, and everyday spoken phrases.',
    level: 'beginner',
    estimatedMinutes: 120,
    isPublished: true,
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'course-hi-daily',
    languageId: 'lang-hi',
    title: 'Everyday Hindi Conversations',
    description: 'Build fluency for markets, travel, dining, and friendly day-to-day interactions.',
    level: 'intermediate',
    estimatedMinutes: 175,
    isPublished: true,
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'course-hi-fluency',
    languageId: 'lang-hi',
    title: 'Expressive Hindi & Culture',
    description: 'Explore idioms, storytelling patterns, and formal discussions with confidence.',
    level: 'advanced',
    estimatedMinutes: 230,
    isPublished: true,
    isActive: true,
    sortOrder: 3,
  },
  // Arabic
  {
    id: 'course-ar-foundations',
    languageId: 'lang-ar',
    title: 'Arabic Foundations',
    description: 'Get comfortable with common greetings, polite phrases, and right-to-left reading basics.',
    level: 'beginner',
    estimatedMinutes: 150,
    isPublished: true,
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'course-ar-daily',
    languageId: 'lang-ar',
    title: 'Conversational Arabic',
    description: 'Practice shopping, directions, hospitality phrases, and practical everyday exchanges.',
    level: 'intermediate',
    estimatedMinutes: 205,
    isPublished: true,
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'course-ar-fluency',
    languageId: 'lang-ar',
    title: 'Advanced Arabic Media & Idioms',
    description: 'Comprehend news vocabulary, formal discourse, and rich idiomatic expressions.',
    level: 'advanced',
    estimatedMinutes: 270,
    isPublished: true,
    isActive: true,
    sortOrder: 3,
  },
] as const;
