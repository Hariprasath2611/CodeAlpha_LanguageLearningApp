# Language Learning App

**CodeAlpha App Development Internship — Project 4**

An offline-first mobile language learning application built with **React Native**, **Expo (SDK 58)**, **TypeScript (strict mode)**, **React Navigation**, and **Expo SQLite**.

This repository completes **Days 16–22** of the 36-day development roadmap, covering core architecture, SQLite persistence with versioned migrations, language selection, course and lesson management, vocabulary and interactive flashcards, settings and accessibility, QA stabilization, and final release packaging.

---

## 1. Problem Statement

Learners using mobile language apps often face cluttered interfaces, mandatory account sign-ups, and constant internet requirements that disrupt short, focused daily study sessions. Beginners need a straightforward, offline-capable mobile app that organizes learning logically—from language selection to structured courses, ordered lessons, and repeatable vocabulary practice—while reliably preserving progress on the device.

## 2. Project Objectives

- Build a clean, layered React Native + TypeScript architecture that is easy to maintain and extend.
- Store all learning content, user progress, flashcard reviews, and preferences locally in SQLite with schema migrations and foreign-key integrity.
- Support an end-to-end learning workflow: **Language → Course → Lesson → Lesson Completion → Vocabulary → Flashcard Review → Settings & Preferences**.
- Deliver accessible controls, light/dark/system theming, adjustable text scaling, and graceful error, loading, and empty states.
- Verify core logic and persistence with automated integration tests executed against real SQLite 3.

---

## 3. Key Features

- **Language Selection & Management**: Choose from **6 starter languages** (Spanish, French, German, Japanese, Hindi, and Arabic with RTL metadata). The selected language persists in SQLite and automatically recovers from missing or inactive stored selections.
- **Course Management & Discovery**: Browse **18 sample courses** spanning `Beginner`, `Intermediate`, and `Advanced` levels across all 6 languages. Includes language filtering, difficulty filtering, wildcard-escaped search, active-status filtering, and detailed course views.
- **Lesson Management & Learning Flow**: Study **21 structured sample lessons** ordered per course with Previous/Next boundary navigation, completion tracking (`not_started`, `in_progress`, `completed`), duplicate completion protection, and automatic resume from the last completed lesson.
- **Vocabulary Management & Interactive Flashcards**: Browse **36 sample vocabulary items** globally, by course, or by lesson; filter by part of speech; search terms, translations, and examples; generate random flashcard decks; flip cards to reveal translations and examples; mark **Know It / Practice Again**; and persist review counts, statuses, and timestamps in SQLite.
- **Progress Persistence & Restart Recovery**: Lesson completions, cumulative time spent, flashcard review histories, selected language, and user preferences all persist across app restarts in `codealpha_language_learning.db`.
- **Settings & Accessibility**:
  - **Learning preferences**: Selected language, preferred difficulty, daily goal (minutes), and reminder toggle.
  - **App preferences**: `System`, `Light`, and `Dark` theme switching, notification toggle, and sound-effects toggle.
  - **Accessibility**: `Small`, `Normal`, and `Large` text scaling with live preview, system reduced-motion detection, `>= 44px` minimum touch targets, semantic accessibility labels/roles/hints, live regions, and confirmation dialog before resetting preferences.

---

## 4. Technology Stack

| Layer | Technology | Version (`package.json`) |
| --- | --- | --- |
| Framework | Expo / React Native | `expo ~58.1.5`, `react-native 0.88.2`, `react 19.3.0` |
| Language | TypeScript (strict mode) | `~6.0.3` |
| Navigation | React Navigation (native stack) | `@react-navigation/native ^7.5.5`, `@react-navigation/native-stack ^7.22.0` |
| Local Database | Expo SQLite | `expo-sqlite ~58.0.20` |
| Web Runtime | React DOM / React Native Web | `react-dom 19.3.0`, `react-native-web ^0.21.4` |
| UI Support | Safe Area Context / Screens / Status Bar | `react-native-safe-area-context ~5.11.1`, `react-native-screens ~4.31.0`, `expo-status-bar ~58.0.6` |
| Testing | Jest / ts-jest / Node `node:sqlite` | `jest ^30.5.2`, `ts-jest ^29.4.15` |
| Linting | ESLint / `eslint-config-expo` | `eslint ^9.39.5`, `eslint-config-expo ~58.0.4` |

---

## 5. Application Architecture

The app follows a clean, layered architecture that separates UI, state hooks, business logic, data access, and persistence:

```text
Screens (UI)
   ↓
Hooks (async state, race-condition & unmount guards)
   ↓
Services (validation, cross-entity rules, orchestration)
   ↓
Repositories (parameterized SQL, transactions, error classification)
   ↓
SQLite Database (migrations v1–v6, FK constraints, integrity checks)
```

Cross-cutting concerns include `PreferencesProvider` (live theme, text scaling, reduced motion), `ErrorBoundary`, centralized typed error hierarchy (`src/utils/errors.ts`), input validation (`src/utils/validation.ts`), and structured logging (`src/utils/logger.ts`).

See [docs/PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md) for full architecture details.

---

## 6. Database Architecture

- **Database file**: `codealpha_language_learning.db`
- **Schema version**: `v6` (`DATABASE_CONFIG.schemaVersion`)
- **Required tables (10)**: `schema_migrations`, `languages`, `courses`, `lessons`, `vocabulary`, `vocabulary_progress`, `quizzes`, `quiz_questions`, `learning_progress`, `user_settings`
- **Integrity**: Foreign-key enforcement (`PRAGMA foreign_keys = ON`), `CHECK` constraints, unique indexes, parameterized SQL, transactional migrations with automatic rollback on failure, and startup `PRAGMA integrity_check`.

| Migration | Name | Summary |
| --- | --- | --- |
| `v1` | `initial_learning_schema` | Creates core domain tables, `schema_migrations`, foreign keys, and base indexes |
| `v2` | `add_course_active_status_and_indexes` | Adds `courses.is_active`, active/level/sort index, and unique `(language_id, title)` index |
| `v3` | `add_lesson_metadata_and_indexes` | Adds `lesson_number`, `difficulty_level`, `is_published`, ordering index, and unique `(course_id, title)` index |
| `v4` | `add_vocabulary_indexes` | Adds unique `(language_id, term)` index and `(language_id, part_of_speech, difficulty_score)` index |
| `v5` | `add_vocabulary_progress` | Creates `vocabulary_progress` (`status`, `review_count`, `last_reviewed_at`) with FK to `vocabulary(id)` |
| `v6` | `add_user_preferences_and_accessibility` | Adds `preferred_difficulty`, `reminder_enabled`, and `text_scale_preference` to `user_settings` |

---

## 7. Project Directory Structure

```text
CodeAlpha_LanguageLearningApp/
├── App.tsx                 # App root, ErrorBoundary, PreferencesProvider, initialization
├── app.json                # Expo config (name, slug, version, Android package, plugins)
├── index.ts                # Expo entry point
├── metro.config.js         # Default Expo Metro configuration
├── jest.config.js          # Jest + ts-jest configuration
├── eslint.config.js        # ESLint flat config (eslint-config-expo)
├── tsconfig.json           # TypeScript strict configuration
├── assets/                 # App icon, adaptive icons, splash-icon, favicon
├── docs/                   # Overview, demo script, submission, QA report, release checklist
└── src/
    ├── components/         # Reusable cards, filter bars, state views, PreferencesProvider, ErrorBoundary
    ├── constants/          # DB config, theme palettes, starter languages & dev sample datasets
    ├── database/           # SQLite connection, schema, migrations (v1–v6), seeders, verification
    ├── hooks/              # 6 async hooks with request sequencing & unmount guards
    ├── models/             # TypeScript domain models (7 files)
    ├── navigation/         # RootNavigator and typed RootStackParamList
    ├── repositories/       # 7 SQLite repositories, base helpers, and contracts
    ├── screens/            # 9 application screens
    ├── services/           # 6 business-logic services and contracts
    ├── types/              # Shared TypeScript helper types
    ├── utils/              # Errors, validation, logging, accessibility helpers
    └── __tests__/          # Jest integration & QA suites backed by real SQLite 3
```

---

## 8. Installation Instructions

```bash
git clone https://github.com/Hariprasath2611/CodeAlpha_LanguageLearningApp.git
cd CodeAlpha_LanguageLearningApp
npm install
```

### Prerequisites
- Node.js (tested with Node.js v24.14.0 for `node:sqlite` test execution)
- npm
- Expo Go app on Android/iOS, an Android emulator, or a modern web browser for manual runtime testing

---

## 9. Environment & Configuration

- No API keys, cloud backend URLs, or `.env` files are required; the app runs completely offline using local Expo SQLite storage.
- App identity is configured in [app.json](app.json):
  - **Name**: `Language Learning App`
  - **Slug**: `codealpha-language-learning-app`
  - **Version**: `1.0.0`
  - **Android package**: `com.codealpha.languagelearningapp`
  - **Config plugin**: `expo-sqlite`
- Metro uses the default Expo configuration in [metro.config.js](metro.config.js).
- No `eas.json` build profile file is currently checked into the repository.

---

## 10. Running the Application

```bash
npm start          # Start Expo development server
npm run android    # Launch on Android emulator or connected device
npm run ios        # Launch on iOS simulator (macOS)
npm run web        # Launch in web browser
```

---

## 11. Testing & Verification

```bash
npm test                                               # Jest suite against real SQLite 3
npm run typecheck                                      # TypeScript strict check (tsc --noEmit)
npm run lint                                           # ESLint check (eslint .)
npx expo export --platform android --output-dir dist   # Verify Android Hermes bundle export
```

### Verified Automated Results (Day 21 / Day 22)

- **Jest (`npm test`)**: **17/17 test suites passed** (exact final Day 22 run recorded in [docs/FINAL_RELEASE_CHECKLIST.md](docs/FINAL_RELEASE_CHECKLIST.md) and [docs/DAY21_QA_REPORT.md](docs/DAY21_QA_REPORT.md)).
- **TypeScript (`npm run typecheck`)**: **0 errors**.
- **ESLint (`npm run lint`)**: **0 errors, 0 warnings**.
- **Android Bundle Export**: `npx expo export --platform android` exits `0` (**930 modules**, `2.4 MB` Hermes `.hbc` bundle).
- **Device Runtime Testing**: **Pending** — no Android emulator or physical device was attached (`adb devices` returned empty).

---

## 12. Screenshots

Real application screenshots are **pending manual capture** because no Android emulator or physical device was attached in the development environment. No mockups or synthetic screenshots are included.

Once captured on a device or emulator, place them in `docs/screenshots/`:

- *[Pending: `docs/screenshots/01-language-selection.png` — Language Selection & Onboarding]*
- *[Pending: `docs/screenshots/02-home.png` — Home Dashboard]*
- *[Pending: `docs/screenshots/03-course-discovery.png` — Course Discovery & Filters]*
- *[Pending: `docs/screenshots/04-lesson-details.png` — Lesson Content & Completion]*
- *[Pending: `docs/screenshots/05-flashcards.png` — Vocabulary Flashcard Practice]*
- *[Pending: `docs/screenshots/06-settings-dark.png` — Settings (Light & Dark Themes)]*

See [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) for the step-by-step demonstration video recording plan.

---

## 13. Known Limitations

- **No device/emulator runtime test yet**: Automated SQLite integration tests, static analysis, and Android Hermes bundle export are verified; live UI testing on an Android device/emulator and TalkBack/VoiceOver accessibility verification remain pending.
- **No APK/AAB artifact generated**: `eas.json` is not configured and no native `android/` build was run; only the Android Expo Hermes JS bundle export has been verified.
- **Splash screen config**: `assets/splash-icon.png` is present, but `app.json` does not yet define a `splash` config block or `expo-splash-screen` plugin.
- **Unimplemented roadmap items**: Quiz UI/repository/service (`quizzes` and `quiz_questions` tables are provisioned in SQLite), local notification scheduling for reminders, audio pronunciation/sound-effect playback, and a hosted privacy policy URL.

---

## 14. Future Improvements

- Build the Quiz module (repository, service, multiple-choice UI, score tracking into `learning_progress`).
- Add scheduled local notification delivery via `expo-notifications` backed by the existing reminder/notification settings.
- Add spoken audio pronunciation and sound-effect feedback backed by `soundEffectsEnabled`.
- Add `eas.json` build profiles for APK/AAB distribution and configure `expo-splash-screen` in `app.json`.
- Capture real device screenshots, record the demo walkthrough, and complete TalkBack/VoiceOver accessibility testing.

---

## 15. Documentation Index

- [docs/PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md) — Architecture, modules, database overview, and capabilities
- [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) — 3–5 minute demonstration video script and recording plan
- [docs/PROJECT_SUBMISSION.md](docs/PROJECT_SUBMISSION.md) — CodeAlpha internship submission summary
- [docs/DAY21_QA_REPORT.md](docs/DAY21_QA_REPORT.md) — Full QA audit, verified defects, fixes, and test evidence
- [docs/FINAL_RELEASE_CHECKLIST.md](docs/FINAL_RELEASE_CHECKLIST.md) — Final release, packaging, security, and submission checklist

---

## 16. Internship Attribution

Developed by **D Hariprasath** as **Project 4 (Language Learning App)** for the **CodeAlpha App Development Internship**.

- **Repository**: https://github.com/Hariprasath2611/CodeAlpha_LanguageLearningApp
- **License**: See [LICENSE](LICENSE).
