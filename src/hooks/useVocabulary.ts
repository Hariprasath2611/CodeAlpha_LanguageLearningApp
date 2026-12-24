import { useCallback, useEffect, useRef, useState } from 'react';

import type { PartOfSpeech, Vocabulary } from '../models';
import type { VocabularyService } from '../services';
import { getUserFriendlyErrorMessage } from '../utils';

export type PartOfSpeechFilter = PartOfSpeech | 'all';

export interface VocabularyDiscoveryState {
  readonly items: Vocabulary[];
  readonly isLoading: boolean;
  readonly hasLoaded: boolean;
  readonly error: string | null;
  readonly searchQuery: string;
  readonly selectedPartOfSpeech: PartOfSpeechFilter;
  readonly hasActiveFilters: boolean;
  readonly setSearchQuery: (query: string) => void;
  readonly setSelectedPartOfSpeech: (pos: PartOfSpeechFilter) => void;
  readonly clearFilters: () => void;
  readonly refresh: () => Promise<void>;
}

export function useVocabulary(
  vocabularyService: VocabularyService,
  options: { readonly languageId?: string | null; readonly lessonId?: string },
): VocabularyDiscoveryState {
  const { languageId, lessonId } = options;
  const [items, setItems] = useState<Vocabulary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPartOfSpeech, setSelectedPartOfSpeech] =
    useState<PartOfSpeechFilter>('all');
  const requestIdRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fetchVocabulary = useCallback(async () => {
    if (!lessonId && !languageId) {
      return [];
    }

    return vocabularyService.discoverVocabulary({
      languageId: languageId ?? undefined,
      lessonId,
      partOfSpeech:
        selectedPartOfSpeech === 'all' ? undefined : selectedPartOfSpeech,
      searchQuery: searchQuery.trim() || undefined,
    });
  }, [languageId, lessonId, searchQuery, selectedPartOfSpeech, vocabularyService]);

  useEffect(() => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    fetchVocabulary()
      .then((result) => {
        if (!mountedRef.current || requestIdRef.current !== requestId) {
          return;
        }
        setItems(result);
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
  }, [fetchVocabulary]);

  const refresh = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    if (mountedRef.current) {
      setIsLoading(true);
      setError(null);
    }

    try {
      const result = await fetchVocabulary();
      if (mountedRef.current && requestIdRef.current === requestId) {
        setItems(result);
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
  }, [fetchVocabulary]);

  const clearFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedPartOfSpeech('all');
  }, []);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || selectedPartOfSpeech !== 'all';

  return {
    items,
    isLoading,
    hasLoaded,
    error,
    searchQuery,
    selectedPartOfSpeech,
    hasActiveFilters,
    setSearchQuery,
    setSelectedPartOfSpeech,
    clearFilters,
    refresh,
  };
}
