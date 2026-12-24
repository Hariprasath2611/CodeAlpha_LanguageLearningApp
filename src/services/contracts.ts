import type {
  Course,
  CourseFilterOptions,
  CreateCourseInput,
  CreateLessonInput,
  CreateVocabularyInput,
  DifficultyLevel,
  LanguageProgressSummary,
  LearningProgress,
  Lesson,
  LessonFilterOptions,
  ProgressStatus,
  TextScalePreference,
  ThemePreference,
  UpdateCourseInput,
  UpdateLessonInput,
  UpdateUserSettingsInput,
  UpdateVocabularyInput,
  UpsertLearningProgressInput,
  UserSettings,
  Vocabulary,
  VocabularyFilterOptions,
  VocabularyProgress,
  VocabularyProgressStatus,
  VocabularyProgressSummary,
} from '../models';

export interface CourseService {
  listCoursesForLanguage(
    languageId: string,
    options?: Pick<CourseFilterOptions, 'includeInactive'>,
  ): Promise<Course[]>;
  listAllCourses(options?: Pick<CourseFilterOptions, 'includeInactive'>): Promise<Course[]>;
  listActiveCourses(languageId?: string): Promise<Course[]>;
  listCoursesByLevel(
    level: DifficultyLevel,
    options?: Omit<CourseFilterOptions, 'level'>,
  ): Promise<Course[]>;
  searchCourses(
    query: string,
    options?: Omit<CourseFilterOptions, 'searchQuery'>,
  ): Promise<Course[]>;
  discoverCourses(options?: CourseFilterOptions): Promise<Course[]>;
  getCourseById(courseId: string): Promise<Course | null>;
  courseExists(courseId: string): Promise<boolean>;
  createCourse(input: CreateCourseInput): Promise<Course>;
  updateCourse(courseId: string, input: UpdateCourseInput): Promise<Course>;
  activateCourse(courseId: string): Promise<Course>;
  deactivateCourse(courseId: string): Promise<Course>;
  deleteCourse(courseId: string): Promise<boolean>;
}

export interface LessonService {
  listLessonsForCourse(courseId: string, options?: LessonFilterOptions): Promise<Lesson[]>;
  listAllLessons(options?: LessonFilterOptions): Promise<Lesson[]>;
  getLessonById(lessonId: string): Promise<Lesson | null>;
  getLessonCount(courseId: string, options?: LessonFilterOptions): Promise<number>;
  lessonExists(lessonId: string): Promise<boolean>;
  getNextLesson(lessonId: string, options?: LessonFilterOptions): Promise<Lesson | null>;
  getPreviousLesson(lessonId: string, options?: LessonFilterOptions): Promise<Lesson | null>;
  createLesson(input: CreateLessonInput): Promise<Lesson>;
  updateLesson(lessonId: string, input: UpdateLessonInput): Promise<Lesson>;
  deleteLesson(lessonId: string): Promise<boolean>;
  reorderLessons(courseId: string, orderedLessonIds: readonly string[]): Promise<Lesson[]>;
}

export interface VocabularyService {
  listVocabularyForLanguage(
    languageId: string,
    options?: Omit<VocabularyFilterOptions, 'languageId'>,
  ): Promise<Vocabulary[]>;
  listVocabularyForCourse(
    courseId: string,
    options?: Omit<VocabularyFilterOptions, 'courseId'>,
  ): Promise<Vocabulary[]>;
  listVocabularyForLesson(lessonId: string): Promise<Vocabulary[]>;
  listAllVocabulary(options?: VocabularyFilterOptions): Promise<Vocabulary[]>;
  discoverVocabulary(options?: VocabularyFilterOptions): Promise<Vocabulary[]>;
  searchVocabulary(
    query: string,
    options?: Omit<VocabularyFilterOptions, 'searchQuery'>,
  ): Promise<Vocabulary[]>;
  getRandomVocabulary(
    limit: number,
    options?: VocabularyFilterOptions,
  ): Promise<Vocabulary[]>;
  getVocabularyById(vocabularyId: string): Promise<Vocabulary | null>;
  getVocabularyCount(options?: VocabularyFilterOptions): Promise<number>;
  vocabularyExists(vocabularyId: string): Promise<boolean>;
  createVocabulary(input: CreateVocabularyInput): Promise<Vocabulary>;
  updateVocabulary(vocabularyId: string, input: UpdateVocabularyInput): Promise<Vocabulary>;
  deleteVocabulary(vocabularyId: string): Promise<boolean>;
  recordVocabularyReview(
    vocabularyId: string,
    status: VocabularyProgressStatus,
  ): Promise<VocabularyProgress>;
  getVocabularyProgress(vocabularyId: string): Promise<VocabularyProgress | null>;
  getVocabularyProgressMap(options?: {
    languageId?: string;
    courseId?: string;
    lessonId?: string;
  }): Promise<Record<string, VocabularyProgress>>;
  getVocabularyProgressSummary(options?: {
    languageId?: string;
    courseId?: string;
    lessonId?: string;
  }): Promise<VocabularyProgressSummary>;
}

export interface LearningProgressService {
  getLanguageProgress(languageId: string): Promise<LearningProgress[]>;
  getCourseProgress(courseId: string): Promise<LearningProgress[]>;
  getLessonProgress(courseId: string, lessonId: string): Promise<LearningProgress | null>;
  getCourseLessonStatusMap(courseId: string): Promise<Record<string, ProgressStatus>>;
  markLessonInProgress(
    languageId: string,
    courseId: string,
    lessonId: string,
  ): Promise<LearningProgress>;
  markLessonCompleted(
    languageId: string,
    courseId: string,
    lessonId: string,
    timeSpentSeconds?: number,
  ): Promise<LearningProgress>;
  getLastCompletedLesson(courseId: string): Promise<Lesson | null>;
  getResumeLesson(courseId: string): Promise<Lesson | null>;
  recordProgress(input: UpsertLearningProgressInput): Promise<LearningProgress>;
  getLanguageSummary(languageId: string): Promise<LanguageProgressSummary>;
}

export interface SettingsService {
  getSettings(): Promise<UserSettings>;
  updateSettings(input: UpdateUserSettingsInput): Promise<UserSettings>;
  setDailyGoal(minutes: number): Promise<UserSettings>;
  setPreferredDifficulty(level: DifficultyLevel): Promise<UserSettings>;
  setReminderEnabled(enabled: boolean): Promise<UserSettings>;
  setNotificationsEnabled(enabled: boolean): Promise<UserSettings>;
  setSoundEffectsEnabled(enabled: boolean): Promise<UserSettings>;
  setThemePreference(theme: ThemePreference): Promise<UserSettings>;
  setTextScalePreference(scale: TextScalePreference): Promise<UserSettings>;
  resetPreferences(options?: { preserveSelectedLanguage?: boolean }): Promise<UserSettings>;
}
