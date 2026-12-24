import { useCallback, useEffect, useRef, useState } from 'react';

import type { Course, CourseLevel } from '../models';
import type { CourseService } from '../services';
import { getUserFriendlyErrorMessage } from '../utils';

export type CourseLevelFilter = CourseLevel | 'all';

export interface CourseDiscoveryState {
  readonly courses: Course[];
  readonly isLoading: boolean;
  readonly hasLoaded: boolean;
  readonly error: string | null;
  readonly searchQuery: string;
  readonly selectedLevel: CourseLevelFilter;
  readonly hasActiveFilters: boolean;
  readonly setSearchQuery: (query: string) => void;
  readonly setSelectedLevel: (level: CourseLevelFilter) => void;
  readonly clearFilters: () => void;
  readonly refresh: () => Promise<void>;
}

export function useCourseDiscovery(
  courseService: CourseService,
  languageId: string | null,
): CourseDiscoveryState {
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<CourseLevelFilter>('all');

  const requestIdRef = useRef(0);

  const fetchCourses = useCallback(async () => {
    if (!languageId) {
      return [];
    }

    return courseService.discoverCourses({
      languageId,
      level: selectedLevel === 'all' ? undefined : selectedLevel,
      searchQuery: searchQuery.trim() || undefined,
      includeInactive: false,
    });
  }, [courseService, languageId, searchQuery, selectedLevel]);

  useEffect(() => {
    let active = true;

    fetchCourses()
      .then((result) => {
        if (!active) {
          return;
        }
        setCourses(result);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) {
          return;
        }
        setError(getUserFriendlyErrorMessage(err));
      })
      .finally(() => {
        if (!active) {
          return;
        }
        setIsLoading(false);
        setHasLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [fetchCourses]);

  const refresh = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setIsLoading(true);
    setError(null);

    try {
      const result = await fetchCourses();
      if (requestIdRef.current === requestId) {
        setCourses(result);
      }
    } catch (err) {
      if (requestIdRef.current === requestId) {
        setError(getUserFriendlyErrorMessage(err));
      }
    } finally {
      if (requestIdRef.current === requestId) {
        setIsLoading(false);
        setHasLoaded(true);
      }
    }
  }, [fetchCourses]);

  const clearFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedLevel('all');
  }, []);

  const hasActiveFilters = searchQuery.trim().length > 0 || selectedLevel !== 'all';

  return {
    courses,
    isLoading,
    hasLoaded,
    error,
    searchQuery,
    selectedLevel,
    hasActiveFilters,
    setSearchQuery,
    setSelectedLevel,
    clearFilters,
    refresh,
  };
}
