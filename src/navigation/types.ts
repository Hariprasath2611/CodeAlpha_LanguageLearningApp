export type RootStackParamList = {
  LanguageSelection: undefined;
  Home: undefined;
  CourseDiscovery: undefined;
  CourseDetails: { courseId: string };
  LessonList: { courseId: string; courseTitle?: string };
  LessonDetails: { courseId: string; lessonId: string; courseTitle?: string };
  VocabularyList: { lessonId?: string; title?: string } | undefined;
  FlashcardPractice: { lessonId?: string; title?: string } | undefined;
  Settings: undefined;
};
