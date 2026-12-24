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
  UpdateCourseInput,
  UpsertLearningProgressInput,
  Vocabulary,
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
  listLessonsForCourse(courseId: string): Promise<Lesson[]>;
  getLessonById(lessonId: string): Promise<Lesson | null>;
  createLesson(input: CreateLessonInput): Promise<Lesson>;
  deleteLesson(lessonId: string): Promise<boolean>;
}

export interface VocabularyService {
  listVocabularyForLanguage(languageId: string): Promise<Vocabulary[]>;
  listVocabularyForLesson(lessonId: string): Promise<Vocabulary[]>;
  getVocabularyById(vocabularyId: string): Promise<Vocabulary | null>;
  createVocabulary(input: CreateVocabularyInput): Promise<Vocabulary>;
  deleteVocabulary(vocabularyId: string): Promise<boolean>;
}

export interface LearningProgressService {
  getLanguageProgress(languageId: string): Promise<LearningProgress[]>;
  getCourseProgress(courseId: string): Promise<LearningProgress[]>;
  recordProgress(input: UpsertLearningProgressInput): Promise<LearningProgress>;
  getLanguageSummary(languageId: string): Promise<LanguageProgressSummary>;
}
