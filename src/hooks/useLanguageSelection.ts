import { useCallback, useEffect, useRef, useState } from 'react';

import type { Language } from '../models';
import type { LanguageService } from '../services';
import { getUserFriendlyErrorMessage } from '../utils';

export interface LanguageSelectionState {
  readonly languages: Language[];
  readonly selectedLanguage: Language | null;
  readonly isLoading: boolean;
  readonly hasLoaded: boolean;
  readonly isSaving: boolean;
  readonly error: string | null;
  readonly notice: string | null;
  readonly selectLanguage: (languageId: string) => Promise<Language | null>;
  readonly clearSelection: () => Promise<void>;
  readonly refresh: () => Promise<void>;
}

export function useLanguageSelection(languageService: LanguageService): LanguageSelectionState {
  const [languages, setLanguages] = useState<Language[]>([]);
  const [selectedLanguage, setSelectedLanguage] = useState<Language | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const savingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fetchSelectionState = useCallback(async () => {
    const [availableLanguages, resolution] = await Promise.all([
      languageService.listLanguages(),
      languageService.resolveSelectedLanguage(),
    ]);
    return { availableLanguages, resolution };
  }, [languageService]);

  useEffect(() => {
    let active = true;

    fetchSelectionState()
      .then(({ availableLanguages, resolution }) => {
        if (!active) {
          return;
        }
        setLanguages(availableLanguages);
        setSelectedLanguage(resolution.language);
        setError(null);
        setNotice(
          resolution.wasInvalidSelectionCleared
            ? 'Your previously selected language is no longer available. Please choose another.'
            : null,
        );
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
  }, [fetchSelectionState]);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const { availableLanguages, resolution } = await fetchSelectionState();
      if (!mountedRef.current) {
        return;
      }
      setLanguages(availableLanguages);
      setSelectedLanguage(resolution.language);
      setNotice(
        resolution.wasInvalidSelectionCleared
          ? 'Your previously selected language is no longer available. Please choose another.'
          : null,
      );
    } catch (err) {
      if (mountedRef.current) {
        setError(getUserFriendlyErrorMessage(err));
      }
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
        setHasLoaded(true);
      }
    }
  }, [fetchSelectionState]);

  const selectLanguage = useCallback(
    async (languageId: string): Promise<Language | null> => {
      if (savingRef.current) {
        return null;
      }
      savingRef.current = true;
      setIsSaving(true);
      setError(null);
      setNotice(null);

      try {
        const selected = await languageService.selectLanguage(languageId);
        if (mountedRef.current) {
          setSelectedLanguage(selected);
        }
        return selected;
      } catch (err) {
        if (mountedRef.current) {
          setError(getUserFriendlyErrorMessage(err));
        }
        return null;
      } finally {
        savingRef.current = false;
        if (mountedRef.current) {
          setIsSaving(false);
        }
      }
    },
    [languageService],
  );

  const clearSelection = useCallback(async () => {
    if (savingRef.current) {
      return;
    }
    savingRef.current = true;
    setIsSaving(true);
    setError(null);
    setNotice(null);

    try {
      await languageService.clearSelectedLanguage();
      if (mountedRef.current) {
        setSelectedLanguage(null);
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(getUserFriendlyErrorMessage(err));
      }
    } finally {
      savingRef.current = false;
      if (mountedRef.current) {
        setIsSaving(false);
      }
    }
  }, [languageService]);

  return {
    languages,
    selectedLanguage,
    isLoading,
    hasLoaded,
    isSaving,
    error,
    notice,
    selectLanguage,
    clearSelection,
    refresh,
  };
}
