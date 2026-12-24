# CodeAlpha Language Learning App

Project 4 of the **CodeAlpha App Development Internship** — a production-oriented mobile language learning application built with **React Native**, **Expo (SDK 58)**, **TypeScript (strict mode)**, **React Navigation**, and **Expo SQLite**.

## Day 16 Foundation

- Clean layered architecture (`components`, `screens`, `navigation`, `services`, `database`, `models`, `repositories`, `hooks`, `constants`, `utils`, `types`, `assets`)
- Strongly typed domain models for `Language`, `Course`, `Lesson`, `Vocabulary`, `Quiz`, `QuizQuestion`, `LearningProgress`, and `UserSettings`
- Versioned SQLite schema (`PRAGMA user_version` + `schema_migrations` audit table) with:
  - Foreign-key enforcement (`PRAGMA foreign_keys = ON`)
  - CHECK constraints and targeted indexes (including partial unique indexes on `learning_progress`)
  - Safe transactional migrations with rollback protection
  - Idempotent starter seeding and startup integrity verification
- Repository-based parameterized SQL data access (`SqliteLanguageRepository`, `SqliteUserSettingsRepository`)
- Persistent language selection service (`LanguageService`) with automatic recovery from missing/inactive stored selections
- Reusable foundation interfaces and services for courses, lessons, vocabulary, and learning progress
- Centralized error hierarchy, input validation, React `ErrorBoundary`, and loading/empty/error UI states
- Automated Jest test suite executed against a real SQLite 3 engine (`node:sqlite`)

## Scripts

```bash
npm start          # Start Expo dev server
npm run android    # Open on Android emulator/device
npm run typecheck  # TypeScript strict type checking
npm run lint       # ESLint verification
npm test           # Run automated Jest test suite
```
