import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { LoadingView } from '../components';
import { COLORS } from '../constants';
import type { DatabaseHealthReport } from '../database';
import { useLanguageSelection } from '../hooks';
import {
  CourseDetailsScreen,
  CourseDiscoveryScreen,
  HomeScreen,
  LanguageSelectionScreen,
} from '../screens';
import type { CourseService, LanguageService } from '../services';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

interface RootNavigatorProps {
  readonly languageService: LanguageService;
  readonly courseService: CourseService;
  readonly databaseHealth: DatabaseHealthReport | null;
}

export function RootNavigator({
  languageService,
  courseService,
  databaseHealth,
}: RootNavigatorProps) {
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

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={selectedLanguage ? 'Home' : 'LanguageSelection'}
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.surface },
          headerTintColor: COLORS.textPrimary,
          headerTitleStyle: { fontWeight: '600' },
          contentStyle: { backgroundColor: COLORS.background },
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
        <Stack.Screen name="Home" options={{ title: 'Language Learning' }}>
          {({ navigation }) => (
            <HomeScreen
              selectedLanguage={selectedLanguage}
              courseService={courseService}
              databaseHealth={databaseHealth}
              onExploreCourses={() => navigation.navigate('CourseDiscovery')}
              onChangeLanguage={() => navigation.navigate('LanguageSelection')}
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
              selectedLanguage={selectedLanguage}
              onBack={() => navigation.goBack()}
            />
          )}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
}
