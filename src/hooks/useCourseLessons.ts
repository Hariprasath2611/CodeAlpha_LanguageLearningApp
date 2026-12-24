import { useCallback, useEffect, useRef, useState } from 'react';

import type { Lesson, ProgressStatus } from '../models';
import type { LessonService } from '../services';
import { getUserFriendlyErrorMessage } from '../utils';

export type LessonStatusMap = Readonly<Record<string, ProgressStatus>>;

export interface CourseLessonsState {
  readonly lessons: Lesson[];
  readonly statusMap: LessonStatusMap;
  readonly completedCount: number;
  readonly totalCount: number;
  readonly resumeLesson: Lesson | null;
  readonly isLoading: boolean;
  readonly hasLoaded: boolean;
  readonly error: string | null;
  readonly refresh: () => Promise<void>;
}

/**
 * Resolves the lesson a learner should resume from based on completed lessons:
 * chooses the first incomplete lesson after the last completed lesson,
 * or the first incomplete lesson overall if none after it are incomplete.
 */
export function resolveResumeLesson(
  lessons: readonly Lesson[],
  statusMap: LessonStatusMap,
): Lesson | null {
  if (lessons.length === 0) {
    return null;
  }

  let lastCompletedIndex = -1;
  for (let i = 0; i < lessons.length; i += 1) {
    const lesson = lessons[i];
    if (lesson && statusMap[lesson.id] === 'completed') {
      lastCompletedIndex = i;
    }
  }

  for (let i = lastCompletedIndex + 1; i < lessons.length; i += 1) {
    const lesson = lessons[i];
    if (lesson && statusMap[lesson.id] !== 'completed') {
      return lesson;
    }
  }

  const firstIncomplete = lessons.find((lesson) => statusMap[lesson.id] !== 'completed');
  return firstIncomplete ?? null;
}

export function useCourseLessons(
  lessonService: LessonService,
  courseId: string,
  loadStatusMap?: () => Promise<LessonStatusMap>,
): CourseLessonsState {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [statusMap, setStatusMap] = useState<LessonStatusMap>({});
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fetchData = useCallback(async () => {
    if (typeof courseId !== 'string' || courseId.trim().length === 0) {
      return { fetchedLessons: [] as Lesson[], fetchedStatuses: {} as LessonStatusMap };
    }

    const [fetchedLessons, fetchedStatuses] = await Promise.all([
      lessonService.listLessonsForCourse(courseId),
      loadStatusMap ? loadStatusMap() : Promise.resolve<LessonStatusMap>({}),
    ]);
    return { fetchedLessons, fetchedStatuses };
  }, [courseId, lessonService, loadStatusMap]);

  useEffect(() => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    fetchData()
      .then(({ fetchedLessons, fetchedStatuses }) => {
        if (!mountedRef.current || requestIdRef.current !== requestId) {
          return;
        }
        setLessons(fetchedLessons);
        setStatusMap(fetchedStatuses);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!mountedRef.current || requestIdRef.current !== requestId) {
          return;
        }
        setError(getUserFriendlyErrorMessage(err));
      })
      .finally(() => {
        if (!mountedRef.current || requestIdRef.current !== requestId) {
          return;
        }
        setIsLoading(false);
        setHasLoaded(true);
      });
  }, [fetchData]);

  const refresh = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    if (mountedRef.current) {
      setIsLoading(true);
      setError(null);
    }

    try {
      const { fetchedLessons, fetchedStatuses } = await fetchData();
      if (mountedRef.current && requestIdRef.current === requestId) {
        setLessons(fetchedLessons);
        setStatusMap(fetchedStatuses);
      }
    } catch (err) {
      if (mountedRef.current && requestIdRef.current === requestId) {
        setError(getUserFriendlyErrorMessage(err));
      }
    } finally {
      if (mountedRef.current && requestIdRef.current === requestId) {
        setIsLoading(false);
        setHasLoaded(true);
      }
    }
  }, [fetchData]);

  const totalCount = lessons.length;
  const completedCount = lessons.filter(
    (lesson) => statusMap[lesson.id] === 'completed',
  ).length;
  const resumeLesson = resolveResumeLesson(lessons, statusMap);

  return {
    lessons,
    statusMap,
    completedCount,
    totalCount,
    resumeLesson,
    isLoading,
    hasLoaded,
    error,
    refresh,
  };
}
