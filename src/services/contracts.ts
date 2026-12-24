import type {
  Course,
  CreateCourseInput,
  CreateLessonInput,
  CreateVocabularyInput,
  LanguageProgressSummary,
  LearningProgress,
  Lesson,
  UpsertLearningProgressInput,
  Vocabulary,
} from '../models';

export interface CourseService {
  listCoursesForLanguage(languageId: string): Promise<Course[]>;
  getCourseById(courseId: string): Promise<Course | null>;
  createCourse(input: CreateCourseInput): Promise<Course>;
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
