# CodeAlpha Language Learning App

Project 4 of the **CodeAlpha App Development Internship** — a production-oriented mobile language learning application built with **React Native**, **Expo (SDK 58)**, **TypeScript (strict mode)**, **React Navigation**, and **Expo SQLite**.

## Day 16 Foundation

- Clean layered architecture (`components`, `screens`, `navigation`, `services`, `database`, `models`, `repositories`, `hooks`, `constants`, `utils`, `types`, `assets`)
- Strongly typed domain models for `Language`, `Course`, `Lesson`, `Vocabulary`, `Quiz`, `QuizQuestion`, `LearningProgress`, and `UserSettings`
- Versioned SQLite schema (`PRAGMA user_version` + `schema_migrations` audit table) with foreign-key enforcement, CHECK constraints, indexes, safe transactional migrations, and integrity verification
- Repository-based parameterized SQL data access (`SqliteLanguageRepository`, `SqliteUserSettingsRepository`)
- Persistent language selection service (`LanguageService`) with automatic recovery from missing/inactive stored selections
- Centralized error hierarchy, input validation, React `ErrorBoundary`, and loading/empty/error UI states

## Day 17 Course Management & Discovery

- **Schema migration v2 (`add_course_active_status_and_indexes`)**: Adds `courses.is_active`, active/level/sort index, and case-insensitive unique `(language_id, title)` constraint while preserving existing v1 course rows
- **`SqliteCourseRepository`**: Implements `createCourse`, `getCourseById`, `getCoursesByLanguage`, `getAllCourses`, `updateCourse`, `deleteCourse`, `getCoursesByLevel`, `getActiveCourses`, `searchCourses`, and `courseExists` with parameterized SQL, wildcard escaping, validation, and transaction safety
- **`DefaultCourseService`**: Full course CRUD, language verification, difficulty & language filtering, text search, combined discovery, activation/deactivation, and empty-result handling
- **Development Sample Data**: 18 idempotent sample courses across 6 languages and beginner/intermediate/advanced levels, cleanly separated from production defaults (`includeSampleData`)
- **Course Discovery UI & Navigation**: `CourseDiscoveryScreen`, `CourseDetailsScreen`, `CourseCard`, `CourseFilterBar`, and `useCourseDiscovery` wired into React Navigation and `HomeScreen`

## Scripts

```bash
npm start          # Start Expo dev server
npm run android    # Open on Android emulator/device
npm run web        # Open in browser (with metro.config.js WASM/COOP/COEP headers)
npm run typecheck  # TypeScript strict type checking
npm run lint       # ESLint verification
npm test           # Run automated Jest test suite
```
