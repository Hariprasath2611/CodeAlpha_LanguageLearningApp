# Demonstration Script & Video Recording Plan

**Project:** CodeAlpha Language Learning App (Project 4)  
**Target Length:** 3–5 minutes  
**Status:** Script ready — **video not yet recorded** (pending Android emulator or physical device session)

---

## Recording Setup

Before recording:
1. Boot an Android emulator (e.g., `Pixel_9_Pro`) or connect a physical Android device with Expo Go or a dev build running.
2. Start the app with a fresh database (`codealpha_language_learning.db`) or clear app data so the onboarding flow is visible from the beginning.
3. Capture screen recording at 1080p portrait orientation with clear audio narration.
4. Capture the 6 recommended screenshots during the same session into `docs/screenshots/`:
   - `01-language-selection.png`
   - `02-home.png`
   - `03-course-discovery.png`
   - `04-lesson-details.png`
   - `05-flashcards.png`
   - `06-settings-dark.png`

---

## 3–5 Minute Walkthrough Script

### 1. Application Introduction (0:00 – 0:30)
- **Visual**: App title screen / Language Selection screen.
- **Narration**:
  > "Hello, I'm D Hariprasath. This is my Language Learning App, Project 4 of the CodeAlpha App Development Internship. It is an offline-first mobile application built with React Native, Expo SDK 58, strict TypeScript, React Navigation, and Expo SQLite. Every course, lesson, flashcard review, and user preference is stored locally on the device using versioned SQLite migrations."

### 2. Language Selection (0:30 – 0:55)
- **Visual**: Scroll through the 6 starter languages (Spanish, French, German, Japanese, Hindi, Arabic — highlighting RTL metadata for Arabic). Select **Spanish** and enter the Home screen.
- **Narration**:
  > "Learners start by picking a language from six built-in options, including RTL support metadata for Arabic. Selecting a language persists immediately to SQLite, so the app remembers your choice across restarts and recovers gracefully if a stored selection ever becomes invalid."

### 3. Course Discovery & Filtering (0:55 – 1:35)
- **Visual**: Open **Course Discovery**. Show Beginner, Intermediate, and Advanced filter chips, type a search query (e.g., `Travel`), clear filters, and open **Spanish Essentials** course details.
- **Narration**:
  > "The Course Discovery screen queries SQLite through a layered service and repository stack. Users can filter by difficulty level—Beginner, Intermediate, or Advanced—or search live across course titles and descriptions with wildcard escaping. Opening a course displays its overview, estimated duration, status, and lesson count."

### 4. Opening & Completing a Lesson (1:35 – 2:20)
- **Visual**: Tap **View Lessons** → open Lesson 1 (**Essential Greetings**) → scroll content → tap **Mark as Completed** → navigate to Lesson 2 using **Next →** → return to Lesson List to show updated completion count and resume indicator.
- **Narration**:
  > "Inside a course, lessons are ordered cleanly with status badges and resume tracking. Opening a lesson loads its structured content alongside Previous and Next navigation that respects boundaries. Tapping 'Mark as Completed' records progress atomically in SQLite, prevents duplicate completion downgrades, and updates the resume pointer to the next lesson."

### 5. Vocabulary & Flashcard Practice (2:20 – 3:15)
- **Visual**: Open **Vocabulary List** → filter by part of speech or search `Hola` → launch **Flashcard Practice** → tap card to flip and reveal translation/example → mark one card **Practice Again** and one card **Know It ✓** → show completion summary.
- **Narration**:
  > "Learners can explore vocabulary globally, by course, or by lesson, with live search and part-of-speech filtering. Flashcard Practice loads a deck with saved review metadata. Each card flips to reveal the translation and example sentence. Marking 'Know It' or 'Practice Again' persists status, review count, and timestamps directly to SQLite, and summarizes progress across the deck."

### 6. Progress Persistence & Restart Recovery (3:15 – 3:45)
- **Visual**: Fully close/force-stop the app from recent apps, relaunch it, and navigate back to Spanish Essentials and Flashcard Practice.
- **Narration**:
  > "Because persistence uses Expo SQLite with foreign-key enforcement and transactions, closing and relaunching the app restores the selected language, completed lessons, resume point, and flashcard review counts with zero network dependency."

### 7. Settings, Theme Switching & Accessibility (3:45 – 4:25)
- **Visual**: Open **Settings** → switch theme from **System** to **Dark** → change text size from **Normal** to **Large** (show live preview & UI scaling) → toggle daily goal / difficulty / reminders → show About section and Reset dialog (cancel without wiping).
- **Narration**:
  > "The Settings screen lets users customize learning preferences—daily goal, preferred difficulty, and reminders—as well as appearance and accessibility. Switching between System, Light, and Dark themes and scaling text between Small, Normal, and Large updates the entire app live through a React context provider, while respecting system reduced-motion preferences."

### 8. Technical Highlights & Closing (4:25 – 4:50)
- **Visual**: Brief overview of repository structure / final Home screen in Dark mode (optional overlay of verified checks).
- **Narration**:
  > "Under the hood, the project follows a clean Screen → Hook → Service → Repository → SQLite architecture with six versioned migrations, strict TypeScript with zero errors, zero ESLint errors or warnings, and comprehensive Jest tests running against real SQLite 3. Thank you for watching!"

---

## Post-Recording Checklist

- [ ] Save video file (e.g., `docs/demo/language-learning-app-demo.mp4` or upload unlisted link).
- [ ] Save real screenshots to `docs/screenshots/` and update links in `README.md`.
- [ ] Add the real video link to `docs/PROJECT_SUBMISSION.md`.
- [ ] Verify audio, legibility in light & dark modes, and duration (3–5 min).
