import type {
  Course,
  CourseFilterOptions,
  CreateCourseInput,
  CreateLanguageInput,
  CreateLessonInput,
  CreateVocabularyInput,
  DifficultyLevel,
  Language,
  LanguageProgressSummary,
  LearningProgress,
  Lesson,
  LessonFilterOptions,
  PartOfSpeech,
  RecordVocabularyReviewInput,
  UpdateCourseInput,
  UpdateLanguageInput,
  UpdateLessonInput,
  UpdateUserSettingsInput,
  UpdateVocabularyInput,
  UpsertLearningProgressInput,
  UserSettings,
  Vocabulary,
  VocabularyFilterOptions,
  VocabularyProgress,
  VocabularyProgressSummary,
} from '../models';

export interface LanguageRepository {
  getAll(): Promise<Language[]>;
  getActive(): Promise<Language[]>;
  getById(id: string): Promise<Language | null>;
  getByCode(code: string): Promise<Language | null>;
  exists(id: string): Promise<boolean>;
  create(input: CreateLanguageInput): Promise<Language>;
  update(id: string, input: UpdateLanguageInput): Promise<Language>;
  upsert(input: CreateLanguageInput): Promise<Language>;
  delete(id: string): Promise<boolean>;
}

export interface UserSettingsRepository {
  ensureSettings(): Promise<UserSettings>;
  getSettings(): Promise<UserSettings>;
  getSelectedLanguageId(): Promise<string | null>;
  setSelectedLanguageId(languageId: string | null): Promise<UserSettings>;
  clearSelectedLanguage(): Promise<UserSettings>;
  updateSettings(input: UpdateUserSettingsInput): Promise<UserSettings>;
  resetSettings(options?: { preserveSelectedLanguage?: boolean }): Promise<UserSettings>;
}

export interface CourseRepository {
  createCourse(input: CreateCourseInput): Promise<Course>;
  getCourseById(id: string): Promise<Course | null>;
  getCoursesByLanguage(
    languageId: string,
    options?: Pick<CourseFilterOptions, 'includeInactive'>,
  ): Promise<Course[]>;
  getAllCourses(options?: Pick<CourseFilterOptions, 'includeInactive'>): Promise<Course[]>;
  updateCourse(id: string, input: UpdateCourseInput): Promise<Course>;
  deleteCourse(id: string): Promise<boolean>;
  getCoursesByLevel(
    level: DifficultyLevel,
    options?: Omit<CourseFilterOptions, 'level'>,
  ): Promise<Course[]>;
  getActiveCourses(languageId?: string): Promise<Course[]>;
  searchCourses(query: string, options?: Omit<CourseFilterOptions, 'searchQuery'>): Promise<Course[]>;
  courseExists(id: string): Promise<boolean>;
}

export interface LessonRepository {
  createLesson(input: CreateLessonInput): Promise<Lesson>;
  getLessonById(id: string): Promise<Lesson | null>;
  getLessonsByCourse(courseId: string, options?: LessonFilterOptions): Promise<Lesson[]>;
  getAllLessons(options?: LessonFilterOptions): Promise<Lesson[]>;
  updateLesson(id: string, input: UpdateLessonInput): Promise<Lesson>;
  deleteLesson(id: string): Promise<boolean>;
  getLessonCount(courseId: string, options?: LessonFilterOptions): Promise<number>;
  getNextLesson(lessonId: string, options?: LessonFilterOptions): Promise<Lesson | null>;
  getPreviousLesson(lessonId: string, options?: LessonFilterOptions): Promise<Lesson | null>;
  lessonExists(id: string): Promise<boolean>;
  reorderLessons(courseId: string, orderedLessonIds: readonly string[]): Promise<Lesson[]>;
}

export interface VocabularyRepository {
  createVocabulary(input: CreateVocabularyInput): Promise<Vocabulary>;
  getVocabularyById(id: string): Promise<Vocabulary | null>;
  getVocabularyByLesson(lessonId: string): Promise<Vocabulary[]>;
  getVocabularyByCourse(
    courseId: string,
    options?: Omit<VocabularyFilterOptions, 'courseId'>,
  ): Promise<Vocabulary[]>;
  getVocabularyByLanguage(
    languageId: string,
    options?: Omit<VocabularyFilterOptions, 'languageId'>,
  ): Promise<Vocabulary[]>;
  getAllVocabulary(options?: VocabularyFilterOptions): Promise<Vocabulary[]>;
  updateVocabulary(id: string, input: UpdateVocabularyInput): Promise<Vocabulary>;
  deleteVocabulary(id: string): Promise<boolean>;
  searchVocabulary(
    query: string,
    options?: Omit<VocabularyFilterOptions, 'searchQuery'>,
  ): Promise<Vocabulary[]>;
  getVocabularyCount(options?: VocabularyFilterOptions): Promise<number>;
  vocabularyExists(id: string): Promise<boolean>;
  getRandomVocabulary(
    limit: number,
    options?: VocabularyFilterOptions,
  ): Promise<Vocabulary[]>;
}

export interface VocabularyProgressRepository {
  getByVocabularyId(vocabularyId: string): Promise<VocabularyProgress | null>;
  getByLanguageId(languageId: string): Promise<VocabularyProgress[]>;
  getByLessonId(lessonId: string): Promise<VocabularyProgress[]>;
  getByCourseId(courseId: string): Promise<VocabularyProgress[]>;
  getAll(): Promise<VocabularyProgress[]>;
  recordReview(input: RecordVocabularyReviewInput): Promise<VocabularyProgress>;
  getSummary(options?: {
    languageId?: string;
    courseId?: string;
    lessonId?: string;
    partOfSpeech?: PartOfSpeech;
  }): Promise<VocabularyProgressSummary>;
  resetProgress(vocabularyId: string): Promise<boolean>;
}

export interface LearningProgressRepository {
  getByLanguageId(languageId: string): Promise<LearningProgress[]>;
  getByCourseId(courseId: string): Promise<LearningProgress[]>;
  getByLesson(courseId: string, lessonId: string): Promise<LearningProgress | null>;
  upsert(input: UpsertLearningProgressInput): Promise<LearningProgress>;
  getLanguageSummary(languageId: string): Promise<LanguageProgressSummary>;
}
