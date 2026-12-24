# CodeAlpha Language Learning App

Project 4 of the **CodeAlpha App Development Internship** — an offline-first mobile language learning application built with **React Native**, **Expo (SDK 58)**, **TypeScript (strict mode)**, **React Navigation**, and **Expo SQLite**.

This repository completes **Phase 1 (Days 16–20)** and **Day 21 QA & Release Readiness** of the 36-day development roadmap.

---

## Main Features

- **Language Selection & Management (Day 16)**: Choose from 6 starter languages (Spanish, French, German, Japanese, Hindi, Arabic — including RTL metadata), persisted in SQLite with automatic recovery from invalid/inactive stored selections.
- **Course Management & Discovery (Day 17)**: Browse courses filtered by active language, difficulty level (`Beginner`, `Intermediate`, `Advanced`), and live search across titles and descriptions with wildcard escaping.
- **Lesson Management & Learning Flow (Day 18)**: Explore ordered lessons per course, read structured lesson content, navigate Previous/Next with boundary awareness, mark lessons completed, and resume from the last completed lesson.
- **Vocabulary & Interactive Flashcards (Day 19)**: Browse vocabulary globally, by course, or by lesson; filter by part of speech and search terms/translations/examples; practice with random decks, flip-to-reveal flashcards, **Know It / Practice Again** tracking, review counts, and persistent SQLite review progress.
- **Settings & Accessibility (Day 20)**: Persistent learning preferences (language, preferred difficulty, daily goal, reminder toggle), app preferences (System/Light/Dark theme, notifications, sound effects), accessibility preferences (Small/Normal/Large text scale, live preview, system reduced-motion detection, `>= 44px` touch targets, screen-reader labels/roles/live regions), reset confirmation dialog, and app information.

---

## Technology Stack

- **Framework**: React Native `0.88.2`, Expo SDK `~58.1.5`
- **Language**: TypeScript `~6.0.3` (strict mode)
- **Navigation**: React Navigation (`@react-navigation/native`, `@react-navigation/native-stack`)
- **Database**: Expo SQLite (`expo-sqlite` `~58.0.20`) with versioned migrations and foreign-key enforcement
- **Web Support**: `react-dom`, `react-native-web`, `metro.config.js` (`.wasm` + COEP/COOP headers)
- **Testing & Quality**: Jest `30`, `ts-jest`, real SQLite 3 test adapter (`node:sqlite`), ESLint (`eslint-config-expo`)

---

## Architecture

```text
src/
├── components/     # Reusable themed/accessible UI cards, filters, state views, PreferencesProvider, ErrorBoundary
├── constants/      # Theme palettes (light/dark), DB config, starter languages & dev sample datasets
├── database/       # Expo SQLite connection, versioned schema & migrations (v1–v6), seeders, health verification
├── hooks/          # useAppInitialization, useLanguageSelection, useCourseDiscovery, useCourseLessons, useVocabulary, useUserSettings
├── models/         # Strongly typed domain models (Language, Course, Lesson, Vocabulary, Quiz, Progress, UserSettings)
├── navigation/     # RootNavigator and typed RootStackParamList
├── repositories/   # Parameterized SQLite repositories & contracts
├── screens/        # LanguageSelection, Home, CourseDiscovery, CourseDetails, LessonList, LessonDetails, VocabularyList, FlashcardPractice, Settings
├── services/       # Business logic services with validation & relationship checks
├── types/          # Shared TypeScript helper types
├── utils/          # Error hierarchy, validation, logging, accessibility helpers
└── __tests__/      # Jest suites executed against real SQLite 3 (in-memory & file-backed restart tests)
```

---

## Installation & Development

```bash
npm install
npm start          # Start Expo dev server
npm run android    # Open on Android emulator/device
npm run web        # Open in browser (COEP/COOP headers configured in metro.config.js)
```

## Verification & Testing Commands

```bash
npm run typecheck  # TypeScript strict type checking (tsc --noEmit)
npm run lint       # ESLint check (eslint .)
npm test           # Run Jest test suite against real SQLite 3
npx expo export --platform android  # Verify Android Hermes bundle export
```

---

## Database & Persistence Overview

Database file: `codealpha_language_learning.db` | Current schema version: **v6**

| Migration | Name | Description |
| --- | --- | --- |
| `v1` | `initial_learning_schema` | Core tables: `schema_migrations`, `languages`, `courses`, `lessons`, `vocabulary`, `quizzes`, `quiz_questions`, `learning_progress`, `user_settings` + indexes & FK constraints |
| `v2` | `add_course_active_status_and_indexes` | Adds `courses.is_active`, active/level/sort index, and case-insensitive unique `(language_id, title)` index |
| `v3` | `add_lesson_metadata_and_indexes` | Adds `lessons.lesson_number`, `difficulty_level`, `is_published`, ordering index, and unique `(course_id, title)` index |
| `v4` | `add_vocabulary_indexes` | Adds unique `(language_id, term)` index and `(language_id, part_of_speech, difficulty_score)` index |
| `v5` | `add_vocabulary_progress` | Adds `vocabulary_progress` table (`status`, `review_count`, `last_reviewed_at`) linked via FK to `vocabulary(id)` |
| `v6` | `add_user_preferences_and_accessibility` | Adds `preferred_difficulty`, `reminder_enabled`, and `text_scale_preference` to `user_settings` |

---

## Screenshots

Screenshots are not captured yet because no live Android emulator or device session was attached during automated development.

- *[Placeholder: Language Selection & Home Screen]*
- *[Placeholder: Course Discovery & Filters]*
- *[Placeholder: Lesson List & Details]*
- *[Placeholder: Vocabulary List & Flashcard Practice]*
- *[Placeholder: Settings (Light & Dark Themes)]*

---

## Current Implementation Status

- **Completed (Days 16–21)**: Core foundation, SQLite v1–v6 migrations, language selection, course management/discovery, lesson management/flow/progress, vocabulary management/search/random decks, interactive flashcards with persistent review progress, settings with live theming/text scaling, accessibility audit, Day 21 QA stabilization fixes, and automated regression coverage (**16/16 suites, 99/99 tests**, 0 TS errors, 0 ESLint errors/warnings, Android Hermes bundle export verified).
- **QA Report**: See [docs/DAY21_QA_REPORT.md](docs/DAY21_QA_REPORT.md) for the full audit scope, verified defects, fixes, test results, and release-readiness status.
- **Pending manual verification**: Visual and screen-reader testing (TalkBack/VoiceOver) on a physical device or booted Android emulator, and live browser verification.
- **Not yet implemented (scheduled for future days)**: Quiz repository/service/UI (`quizzes` and `quiz_questions` schema tables are already provisioned), scheduled local notification delivery for reminders, sound effect playback assets, and hosted privacy policy URL.
