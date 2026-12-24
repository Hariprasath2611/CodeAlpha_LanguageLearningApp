# CodeAlpha Language Learning App

Project 4 of the **CodeAlpha App Development Internship** — a production-oriented mobile language learning application built with **React Native**, **Expo (SDK 58)**, **TypeScript (strict mode)**, **React Navigation**, and **Expo SQLite**.

## Day 16 — Foundation, Architecture & Database
- Layered architecture (`components`, `screens`, `navigation`, `services`, `database`, `models`, `repositories`, `hooks`, `constants`, `utils`, `types`, `assets`)
- Strongly typed domain models, versioned SQLite schema (`PRAGMA user_version` + `schema_migrations`), FK enforcement, transactional migrations, and integrity checks
- `SqliteLanguageRepository`, `SqliteUserSettingsRepository`, `LanguageService`, error boundary, and validation helpers

## Day 17 — Course Management & Course Discovery
- Migration v2 (`add_course_active_status_and_indexes`): `courses.is_active`, active/level/sort index, and case-insensitive unique `(language_id, title)` constraint
- `SqliteCourseRepository` (10 operations) and `DefaultCourseService` with language/level/search discovery and activation/deactivation
- 18 idempotent sample courses across 6 languages and beginner/intermediate/advanced levels
- `CourseDiscoveryScreen`, `CourseDetailsScreen`, `CourseCard`, `CourseFilterBar`, and `useCourseDiscovery`

## Day 18 — Lesson Management & Lesson Learning Flow
- Migration v3 (`add_lesson_metadata_and_indexes`): `lessons.lesson_number`, `difficulty_level`, `is_published`, ordering index, and case-insensitive unique `(course_id, title)` constraint
- `SqliteLessonRepository` (11 operations including `getNextLesson`, `getPreviousLesson`, `getLessonCount`, and transactional `reorderLessons`) and `DefaultLessonService`
- 21 structured development sample lessons linked to starter courses (`includeSampleData` opt-out supported)
- `SqliteLearningProgressRepository` and `DefaultLearningProgressService` reusing `learning_progress` (`not_started` → `in_progress` → `completed`, timestamps, course summary, and resume-from-last-completed logic)

## Day 19 — Vocabulary Management & Flashcard Practice
- Migration v4 (`add_vocabulary_indexes`): case-insensitive unique `(language_id, term)` constraint and `(language_id, part_of_speech, difficulty_score)` index
- `SqliteVocabularyRepository` (10 operations) and `DefaultVocabularyService` with language/lesson/part-of-speech/difficulty filtering, wildcard-escaped search, and FK relationship validation
- 36 sample vocabulary entries across all 6 starter languages linked to lessons (with pronunciation, part of speech, example sentences, and difficulty scores)
- `VocabularyListScreen`, `VocabularyCard`, `VocabularyFilterBar`, `useVocabulary`, and interactive `FlashcardPracticeScreen` (flip/reveal, Know It / Practice Again tracking, session summary, and review-missed-cards loop) integrated into `HomeScreen`, `LessonDetailsScreen`, and React Navigation

## Scripts

```bash
npm start          # Start Expo dev server
npm run android    # Open on Android emulator/device
npm run web        # Open in browser (with metro.config.js WASM/COOP/COEP headers)
npm run typecheck  # TypeScript strict type checking
npm run lint       # ESLint verification
npm test           # Run automated Jest test suite
```
