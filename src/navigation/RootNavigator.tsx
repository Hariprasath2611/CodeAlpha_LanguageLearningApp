import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, Text } from 'react-native';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { LoadingView, usePreferences } from '../components';
import { useLanguageSelection } from '../hooks';
import type { Lesson, ProgressStatus } from '../models';
import {
  CourseDetailsScreen,
  CourseDiscoveryScreen,
  FlashcardPracticeScreen,
  HomeScreen,
  LanguageSelectionScreen,
  LessonDetailsScreen,
  LessonListScreen,
  SettingsScreen,
  VocabularyListScreen,
} from '../screens';
import type {
  CourseService,
  LanguageService,
  LearningProgressService,
  LessonService,
  VocabularyService,
} from '../services';
import { getUserFriendlyErrorMessage, logger } from '../utils';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

interface RootNavigatorProps {
  readonly languageService: LanguageService;
  readonly courseService: CourseService;
  readonly lessonService: LessonService;
  readonly vocabularyService: VocabularyService;
  readonly learningProgressService: LearningProgressService;
  readonly databaseHealth: import('../database').DatabaseHealthReport | null;
}

interface LessonListRouteContainerProps {
  readonly courseId: string;
  readonly courseTitle?: string;
  readonly lessonService: LessonService;
  readonly learningProgressService: LearningProgressService;
  readonly addFocusListener: (callback: () => void) => () => void;
  readonly onSelectLesson: (lesson: Lesson) => void;
}

function LessonListRouteContainer({
  courseId,
  courseTitle,
  lessonService,
  learningProgressService,
  addFocusListener,
  onSelectLesson,
}: LessonListRouteContainerProps) {
  const [focusVersion, setFocusVersion] = useState(0);

  useEffect(() => {
    return addFocusListener(() => {
      setFocusVersion((prev) => prev + 1);
    });
  }, [addFocusListener]);

  const loadStatusMap = useCallback(async () => {
    void focusVersion;
    if (!courseId.trim()) {
      return {};
    }
    return learningProgressService.getCourseLessonStatusMap(courseId);
  }, [courseId, learningProgressService, focusVersion]);

  return (
    <LessonListScreen
      courseId={courseId}
      courseTitle={courseTitle}
      lessonService={lessonService}
      loadStatusMap={loadStatusMap}
      onSelectLesson={onSelectLesson}
    />
  );
}

interface LessonDetailsRouteContainerProps {
  readonly courseId: string;
  readonly lessonId: string;
  readonly courseTitle?: string;
  readonly courseService: CourseService;
  readonly lessonService: LessonService;
  readonly vocabularyService: VocabularyService;
  readonly learningProgressService: LearningProgressService;
  readonly onPracticeVocabulary: (lesson: Lesson) => void;
  readonly onNavigateToLesson: (lesson: Lesson) => void;
  readonly onBack: () => void;
}

function LessonDetailsRouteContainer({
  courseId,
  lessonId,
  courseTitle,
  courseService,
  lessonService,
  vocabularyService,
  learningProgressService,
  onPracticeVocabulary,
  onNavigateToLesson,
  onBack,
}: LessonDetailsRouteContainerProps) {
  const [status, setStatus] = useState<ProgressStatus>('not_started');
  const [languageId, setLanguageId] = useState<string | null>(null);
  const [vocabularyCount, setVocabularyCount] = useState<number>(0);
  const [isUpdating, setIsUpdating] = useState(false);
  const [progressError, setProgressError] = useState<string | null>(null);
  const updatingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!courseId.trim() || !lessonId.trim()) {
      return;
    }

    let active = true;

    async function syncLessonStart(): Promise<void> {
      try {
        const [course, vocabCount] = await Promise.all([
          courseService.getCourseById(courseId),
          vocabularyService.getVocabularyCount({ lessonId }),
        ]);
        if (!active) {
          return;
        }
        setVocabularyCount(vocabCount);

        if (!course) {
          return;
        }
        setLanguageId(course.languageId);

        const lessonExists = await lessonService.lessonExists(lessonId);
        if (!active || !lessonExists) {
          return;
        }

        const updated = await learningProgressService.markLessonInProgress(
          course.languageId,
          courseId,
          lessonId,
        );
        if (active) {
          setStatus(updated.status);
          setProgressError(null);
        }
      } catch (err) {
        logger.warn('Unable to record lesson start progress', { courseId, lessonId, error: err });
        if (active) {
          setProgressError(getUserFriendlyErrorMessage(err));
        }
      }
    }

    void syncLessonStart();

    return () => {
      active = false;
    };
  }, [courseId, courseService, learningProgressService, lessonId, lessonService, vocabularyService]);

  const handleMarkCompleted = useCallback(
    async (lesson: Lesson) => {
      if (!languageId || updatingRef.current) {
        return;
      }
      updatingRef.current = true;
      setIsUpdating(true);
      setProgressError(null);
      try {
        const updated = await learningProgressService.markLessonCompleted(
          languageId,
          lesson.courseId,
          lesson.id,
        );
        if (mountedRef.current) {
          setStatus(updated.status);
        }
      } catch (err) {
        logger.error('Failed to mark lesson completed', {
          courseId: lesson.courseId,
          lessonId: lesson.id,
          error: err,
        });
        if (mountedRef.current) {
          setProgressError(getUserFriendlyErrorMessage(err));
        }
      } finally {
        updatingRef.current = false;
        if (mountedRef.current) {
          setIsUpdating(false);
        }
      }
    },
    [languageId, learningProgressService],
  );

  return (
    <LessonDetailsScreen
      lessonId={lessonId}
      courseTitle={courseTitle}
      lessonService={lessonService}
      completionStatus={status}
      isUpdatingProgress={isUpdating}
      progressError={progressError}
      vocabularyCount={vocabularyCount}
      onMarkCompleted={handleMarkCompleted}
      onPracticeVocabulary={onPracticeVocabulary}
      onNavigateToLesson={onNavigateToLesson}
      onBack={onBack}
    />
  );
}

export function RootNavigator({
  languageService,
  courseService,
  lessonService,
  vocabularyService,
  learningProgressService,
  databaseHealth,
}: RootNavigatorProps) {
  const { colors, resolvedScheme, reduceMotionEnabled } = usePreferences();
  const {
    languages,
    selectedLanguage,
    isLoading,
    hasLoaded,
    isSaving,
    error,
    notice,
    selectLanguage,
    refresh,
  } = useLanguageSelection(languageService);

  if (!hasLoaded && isLoading) {
    return <LoadingView message="Restoring your learning preferences..." />;
  }

  const baseTheme = resolvedScheme === 'dark' ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.textPrimary,
      border: colors.border,
      notification: colors.accent,
    },
  };

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator
        initialRouteName={selectedLanguage ? 'Home' : 'LanguageSelection'}
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.textPrimary,
          headerTitleStyle: { fontWeight: '600' },
          contentStyle: { backgroundColor: colors.background },
          animation: reduceMotionEnabled ? 'none' : 'default',
        }}
      >
        <Stack.Screen name="LanguageSelection" options={{ title: 'Select Language' }}>
          {({ navigation }) => (
            <LanguageSelectionScreen
              languages={languages}
              selectedLanguage={selectedLanguage}
              isLoading={isLoading}
              isSaving={isSaving}
              error={error}
              notice={notice}
              onSelectLanguage={selectLanguage}
              onRefresh={refresh}
              onContinue={() => navigation.navigate('Home')}
            />
          )}
        </Stack.Screen>
        <Stack.Screen
          name="Home"
          options={({ navigation }) => ({
            title: 'Language Learning',
            headerRight: () => (
              <Pressable
                onPress={() => navigation.navigate('Settings')}
                accessibilityRole="button"
                accessibilityLabel="Open settings"
                accessibilityHint="Opens learning, appearance, and accessibility preferences"
                style={{ paddingHorizontal: 10, paddingVertical: 8, minHeight: 44, justifyContent: 'center' }}
              >
                <Text style={{ color: colors.primary, fontWeight: '600', fontSize: 15 }}>
                  Settings
                </Text>
              </Pressable>
            ),
          })}
        >
          {({ navigation }) => (
            <HomeScreen
              selectedLanguage={selectedLanguage}
              courseService={courseService}
              vocabularyService={vocabularyService}
              databaseHealth={databaseHealth}
              addFocusListener={(callback) => navigation.addListener('focus', callback)}
              onExploreCourses={() => navigation.navigate('CourseDiscovery')}
              onBrowseVocabulary={() => navigation.navigate('VocabularyList')}
              onChangeLanguage={() => navigation.navigate('LanguageSelection')}
              onOpenSettings={() => navigation.navigate('Settings')}
            />
          )}
        </Stack.Screen>
        <Stack.Screen name="CourseDiscovery" options={{ title: 'Courses' }}>
          {({ navigation }) => (
            <CourseDiscoveryScreen
              courseService={courseService}
              selectedLanguage={selectedLanguage}
              onSelectCourse={(course) =>
                navigation.navigate('CourseDetails', { courseId: course.id })
              }
              onChooseLanguage={() => navigation.navigate('LanguageSelection')}
            />
          )}
        </Stack.Screen>
        <Stack.Screen name="CourseDetails" options={{ title: 'Course Details' }}>
          {({ route, navigation }) => (
            <CourseDetailsScreen
              courseId={route.params.courseId}
              courseService={courseService}
              lessonService={lessonService}
              selectedLanguage={selectedLanguage}
              onViewLessons={(course) =>
                navigation.navigate('LessonList', {
                  courseId: course.id,
                  courseTitle: course.title,
                })
              }
              onBack={() => navigation.goBack()}
            />
          )}
        </Stack.Screen>
        <Stack.Screen name="LessonList" options={{ title: 'Lessons' }}>
          {({ route, navigation }) => (
            <LessonListRouteContainer
              courseId={route.params.courseId}
              courseTitle={route.params.courseTitle}
              lessonService={lessonService}
              learningProgressService={learningProgressService}
              addFocusListener={(callback) => navigation.addListener('focus', callback)}
              onSelectLesson={(lesson) =>
                navigation.navigate('LessonDetails', {
                  courseId: lesson.courseId,
                  lessonId: lesson.id,
                  courseTitle: route.params.courseTitle,
                })
              }
            />
          )}
        </Stack.Screen>
        <Stack.Screen name="LessonDetails" options={{ title: 'Lesson' }}>
          {({ route, navigation }) => (
            <LessonDetailsRouteContainer
              courseId={route.params.courseId}
              lessonId={route.params.lessonId}
              courseTitle={route.params.courseTitle}
              courseService={courseService}
              lessonService={lessonService}
              vocabularyService={vocabularyService}
              learningProgressService={learningProgressService}
              onPracticeVocabulary={(lesson) =>
                navigation.navigate('VocabularyList', {
                  lessonId: lesson.id,
                  title: lesson.title,
                })
              }
              onNavigateToLesson={(target) =>
                navigation.replace('LessonDetails', {
                  courseId: target.courseId,
                  lessonId: target.id,
                  courseTitle: route.params.courseTitle,
                })
              }
              onBack={() => navigation.goBack()}
            />
          )}
        </Stack.Screen>
        <Stack.Screen name="VocabularyList" options={{ title: 'Vocabulary' }}>
          {({ route, navigation }) => (
            <VocabularyListScreen
              vocabularyService={vocabularyService}
              selectedLanguage={selectedLanguage}
              lessonId={route.params?.lessonId}
              title={route.params?.title}
              onStartFlashcards={() =>
                navigation.navigate('FlashcardPractice', {
                  lessonId: route.params?.lessonId,
                  title: route.params?.title,
                })
              }
              onChooseLanguage={() => navigation.navigate('LanguageSelection')}
            />
          )}
        </Stack.Screen>
        <Stack.Screen name="FlashcardPractice" options={{ title: 'Flashcards' }}>
          {({ route, navigation }) => (
            <FlashcardPracticeScreen
              vocabularyService={vocabularyService}
              selectedLanguage={selectedLanguage}
              lessonId={route.params?.lessonId}
              title={route.params?.title}
              onBack={() => navigation.goBack()}
            />
          )}
        </Stack.Screen>
        <Stack.Screen name="Settings" options={{ title: 'Settings' }}>
          {({ navigation }) => (
            <SettingsScreen
              selectedLanguage={selectedLanguage}
              onChangeLanguage={() => navigation.navigate('LanguageSelection')}
            />
          )}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
}
