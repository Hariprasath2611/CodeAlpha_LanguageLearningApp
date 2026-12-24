# Project Overview — Language Learning App

**CodeAlpha App Development Internship — Project 4**  
**Repository:** `https://github.com/Hariprasath2611/CodeAlpha_LanguageLearningApp`  
**Version:** `1.0.0` | **Expo SDK:** `~58.1.5` | **Schema Version:** `v6`

---

## 1. Project Purpose

The Language Learning App is an offline-first mobile application designed to help learners study new languages in a structured, distraction-free flow without requiring accounts or network connectivity. It demonstrates production-style React Native architecture, strict TypeScript modeling, versioned SQLite persistence, and comprehensive automated integration testing.

---

## 2. Main Features

| Feature Area | Implemented Capabilities |
| --- | --- |
| Language Selection | 6 starter languages (Spanish, French, German, Japanese, Hindi, Arabic with RTL metadata); SQLite persistence; automatic recovery from missing/inactive stored IDs. |
| Course Discovery | 18 sample courses across Beginner, Intermediate, and Advanced levels; language, active-status, and difficulty filtering; wildcard-escaped search; course details screen. |
| Lesson Learning Flow | 21 sample lessons with stable ordering; lesson list & details; Previous/Next boundary navigation; completion tracking; duplicate completion protection; automatic resume from last completed lesson. |
| Vocabulary & Flashcards | 36 sample vocabulary items; CRUD repository; filtering by language, course, lesson, and part of speech; search; random deck retrieval; flip-to-reveal flashcards; Know It / Practice Again tracking; persistent review counts and summaries. |
| Settings & Preferences | Selected language, preferred difficulty, daily goal (minutes), reminder toggle, notification toggle, sound-effects toggle, System/Light/Dark themes, Small/Normal/Large text scaling with live preview, reset confirmation dialog, app metadata. |
| Accessibility | Semantic roles, labels, hints, live regions, `>= 44px` minimum touch targets, light/dark contrast palettes, dynamic text scaling, system reduced-motion detection. |

---

## 3. Technology Stack

- **Mobile Framework**: React Native `0.88.2`, Expo SDK `~58.1.5`, React `19.3.0`
- **Language**: TypeScript `~6.0.3` (`strict`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noUncheckedIndexedAccess`, `forceConsistentCasingInFileNames`)
- **Navigation**: `@react-navigation/native` `^7.5.5`, `@react-navigation/native-stack` `^7.22.0`
- **Database**: `expo-sqlite` `~58.0.20`
- **Web Compatibility**: `react-dom` `19.3.0`, `react-native-web` `^0.21.4`
- **Testing**: Jest `^30.5.2`, `ts-jest` `^29.4.15`, real SQLite 3 test adapter backed by Node's built-in `node:sqlite`
- **Code Quality**: ESLint `^9.39.5` with `eslint-config-expo` `~58.0.4`

---

## 4. Architecture Overview

The application uses a strict layered architecture with clear separation of concerns:

1. **Models (`src/models/`)**: Strongly typed interfaces and input DTOs for `Language`, `Course`, `Lesson`, `Vocabulary`, `VocabularyProgress`, `Quiz`, `QuizQuestion`, `LearningProgress`, and `UserSettings`.
2. **Database (`src/database/`)**: Connection management, `PRAGMA foreign_keys = ON`, schema definitions, versioned transactional migrations (`v1`–`v6`), idempotent seeders (with clean separation between starter defaults and development sample data), and startup health verification (`verifyDatabaseInitialization`).
3. **Repositories (`src/repositories/`)**: Parameterized SQLite implementations (`SqliteLanguageRepository`, `SqliteCourseRepository`, `SqliteLessonRepository`, `SqliteVocabularyRepository`, `SqliteVocabularyProgressRepository`, `SqliteLearningProgressRepository`, `SqliteUserSettingsRepository`) with input validation, transactions, and SQLite error classification.
4. **Services (`src/services/`)**: Business logic, cross-entity validation, relationship checks, and summary orchestration (`DefaultLanguageService`, `DefaultCourseService`, `DefaultLessonService`, `DefaultVocabularyService`, `DefaultLearningProgressService`, `DefaultSettingsService`).
5. **Hooks (`src/hooks/`)**: State-management hooks (`useAppInitialization`, `useLanguageSelection`, `useCourseDiscovery`, `useCourseLessons`, `useVocabulary`, `useUserSettings`) with `requestIdRef` sequencing and `mountedRef` unmount guards to prevent race conditions and state updates after unmount.
6. **Navigation (`src/navigation/`)**: Typed React Navigation native stack (`RootNavigator`, `RootStackParamList`).
7. **Screens & Components (`src/screens/`, `src/components/`)**: 9 screens and reusable themed/accessible UI components wrapped in `ErrorBoundary` and `PreferencesProvider`.
8. **Utilities (`src/utils/`)**: Typed error hierarchy (`AppError`, `DatabaseError`, `ValidationError`, `NotFoundError`, `NotImplementedError`), validation helpers, logger, and accessibility helpers.

### Application Data Flow

```text
User Interaction
  → Screen (src/screens/)
  → Hook (src/hooks/) [requestIdRef + mountedRef]
  → Service (src/services/) [validation & business rules]
  → Repository (src/repositories/) [parameterized SQL & transactions]
  → Expo SQLite (codealpha_language_learning.db)
```

---

## 5. Database Overview

- **File**: `codealpha_language_learning.db`
- **Current Version**: `v6` (`DATABASE_CONFIG.schemaVersion`)
- **Tables (10)**:
  - `schema_migrations` — tracks applied migration versions and timestamps
  - `languages` — supported learning languages, direction (`ltr`/`rtl`), active flag, sort order
  - `courses` — linked to `languages(id)` via FK (`ON DELETE CASCADE`), level, duration, active/published status
  - `lessons` — linked to `courses(id)` via FK (`ON DELETE CASCADE`), number, type, difficulty, content, published flag
  - `vocabulary` — linked to `languages(id)` (`CASCADE`) and optional `lessons(id)` (`SET NULL`), term, translation, pronunciation, part of speech, examples, difficulty
  - `vocabulary_progress` — linked to `vocabulary(id)` (`CASCADE`), status (`known`/`practice_again`), review count, `last_reviewed_at`
  - `quizzes` — provisioned for future quiz module, linked to `courses(id)` and optional `lessons(id)`
  - `quiz_questions` — provisioned for future quiz module, linked to `quizzes(id)`
  - `learning_progress` — tracks lesson/quiz status, score, attempts, time spent, `last_studied_at`, and `completed_at`
  - `user_settings` — single-row preferences store (`id = 1`, enforced via `CHECK` constraint)

Migrations `v1` through `v6` execute inside SQLite transactions; any failure rolls back both DDL changes and `PRAGMA user_version` / `schema_migrations` records.

---

## 6. Implemented Capabilities vs. Planned Future Work

### Implemented (Days 16–22)
- Full offline persistence layer with `v1`–`v6` migrations and startup health verification.
- Complete Language, Course, Lesson, Vocabulary, Flashcard Progress, Learning Progress, and Settings modules.
- Live System/Light/Dark theming and Small/Normal/Large text scaling via `PreferencesProvider`.
- Real SQLite 3 automated tests covering CRUD, validation, FK constraints, incremental migrations, rollbacks, restart persistence, and end-to-end learning workflows.

### Known Limitations & Planned Work
- Interactive Quiz repository, service, and UI are not yet implemented (database tables exist).
- Reminder and notification toggles persist preferences, but scheduled local notifications (`expo-notifications`) are not yet integrated.
- Sound-effects toggle persists preference, but audio playback assets are not yet included.
- Privacy policy notice is an in-app placeholder with no hosted URL.
- `assets/splash-icon.png` exists on disk, but `app.json` does not yet configure a `splash` section or `expo-splash-screen` plugin.
- `eas.json` is not configured and no APK/AAB build has been produced yet.
- Runtime verification on a physical Android device or emulator (including TalkBack/VoiceOver) and screenshot/video capture remain pending manual steps.
