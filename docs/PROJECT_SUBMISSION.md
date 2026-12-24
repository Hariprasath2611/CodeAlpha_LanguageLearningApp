# CodeAlpha Internship — Project Submission Document

*(Prepared for user review. Do **not** submit automatically — submit manually through the official CodeAlpha form after completing pending verification assets.)*

---

## Project Details

- **Project Name:** Language Learning App
- **Internship Program:** CodeAlpha App Development Internship
- **Internship Project Number:** Project 4
- **GitHub Repository:** https://github.com/Hariprasath2611/CodeAlpha_LanguageLearningApp
- **Branch:** `main`
- **Version:** `1.0.0`
- **Demo Video:** *[Pending manual recording — script ready at `docs/DEMO_SCRIPT.md`]*
- **Screenshots:** *[Pending manual capture on Android device/emulator — target path `docs/screenshots/`]*

---

## Project Summary

The Language Learning App is an offline-first mobile application built with React Native, Expo (SDK 58), strict TypeScript, React Navigation, and Expo SQLite. It guides learners through a structured local study workflow—selecting a language, discovering courses, reading and completing ordered lessons, practicing vocabulary with interactive flashcards, tracking persistent progress, and customizing themes and accessibility settings—without requiring an internet connection or user account.

---

## Implemented Features

1. **Language Selection & Management**: 6 starter languages (Spanish, French, German, Japanese, Hindi, Arabic with RTL metadata), persisted in SQLite with invalid-selection recovery.
2. **Course Management & Discovery**: 18 sample courses across Beginner, Intermediate, and Advanced levels; language, active-status, and difficulty filters; wildcard-escaped search; course details screen.
3. **Lesson Management & Progress**: 21 sample lessons ordered per course; Previous/Next boundary navigation; completion persistence (`not_started`, `in_progress`, `completed`); duplicate completion idempotency; automatic resume from last completed lesson.
4. **Vocabulary & Interactive Flashcards**: 36 sample vocabulary items; CRUD repository; language/course/lesson/part-of-speech filtering; search; random decks; flip-to-reveal flashcards; Know It / Practice Again tracking; persistent review counts and summaries.
5. **Settings & Accessibility**: Learning preferences (language, difficulty, daily goal, reminder toggle), System/Light/Dark themes, Small/Normal/Large text scaling with live preview, reduced-motion awareness, semantic screen-reader labels/roles/hints, `>= 44px` touch targets, and confirmation dialog before resetting preferences.
6. **Reliability & Persistence**: Versioned transactional SQLite migrations (`v1`–`v6`, 10 tables), foreign-key enforcement, startup health verification, race-condition and unmount guards in hooks, centralized error handling, and ErrorBoundary.

---

## Technology Stack

- **Framework**: React Native `0.88.2`, Expo SDK `~58.1.5`, React `19.3.0`
- **Language**: TypeScript `~6.0.3` (strict mode)
- **Navigation**: React Navigation (`@react-navigation/native`, `@react-navigation/native-stack`)
- **Database**: Expo SQLite (`expo-sqlite ~58.0.20`)
- **Web Support**: `react-dom`, `react-native-web`
- **Testing & Linting**: Jest `30`, `ts-jest`, real SQLite 3 via Node `node:sqlite`, ESLint (`eslint-config-expo`)

---

## Testing & Verification Evidence

- **Automated Tests (`npm test`)**: Real SQLite 3 Jest integration tests covering schema migrations, rollbacks, FK integrity, CRUD repositories, services, restart persistence, cross-feature QA workflows, and release configuration (exact final Day 22 run recorded in `docs/FINAL_RELEASE_CHECKLIST.md`).
- **TypeScript (`npm run typecheck`)**: `0` errors under strict mode.
- **ESLint (`npm run lint`)**: `0` errors, `0` warnings.
- **Android Bundle Export**: `npx expo export --platform android` succeeds (`EXPORT_EXIT=0`, 930 modules, `2.4 MB` Hermes `.hbc` bundle).
- **QA Documentation**: See `docs/DAY21_QA_REPORT.md` for full audit scope, verified defects fixed, and test evidence.

---

## Known Limitations

- Live runtime testing on an Android emulator or physical device (and TalkBack/VoiceOver verification) has not yet been executed in this environment.
- Real screenshots and a recorded demo video are pending manual capture.
- No APK/AAB binary has been built (`eas.json` is not configured; only Android JS bundle export was verified).
- Quiz UI/repository/service (`quizzes` and `quiz_questions` tables already exist), local notification delivery for reminders, audio playback assets, and a hosted privacy policy URL are scheduled for future development.

---

## Submission Status

- **Code & Documentation**: Ready for user review on `origin/main`.
- **Official CodeAlpha Form**: **Not submitted** (awaiting user review, device smoke test, screenshots, and demo video).
