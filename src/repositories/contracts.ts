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
  UpdateCourseInput,
  UpdateLanguageInput,
  UpdateUserSettingsInput,
  UpsertLearningProgressInput,
  UserSettings,
  Vocabulary,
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
  getByCourseId(courseId: string): Promise<Lesson[]>;
  getById(id: string): Promise<Lesson | null>;
  create(input: CreateLessonInput): Promise<Lesson>;
  delete(id: string): Promise<boolean>;
}

export interface VocabularyRepository {
  getByLanguageId(languageId: string): Promise<Vocabulary[]>;
  getByLessonId(lessonId: string): Promise<Vocabulary[]>;
  getById(id: string): Promise<Vocabulary | null>;
  create(input: CreateVocabularyInput): Promise<Vocabulary>;
  delete(id: string): Promise<boolean>;
}

export interface LearningProgressRepository {
  getByLanguageId(languageId: string): Promise<LearningProgress[]>;
  getByCourseId(courseId: string): Promise<LearningProgress[]>;
  upsert(input: UpsertLearningProgressInput): Promise<LearningProgress>;
  getLanguageSummary(languageId: string): Promise<LanguageProgressSummary>;
}
