import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { UpdateUserSettingsInput, UserSettings } from '../models';
import type { SettingsService } from '../services';
import { getUserFriendlyErrorMessage } from '../utils';

export interface UserSettingsState {
  readonly settings: UserSettings | null;
  readonly isLoading: boolean;
  readonly hasLoaded: boolean;
  readonly isSaving: boolean;
  readonly error: string | null;
  readonly feedback: string | null;
  readonly updateSettings: (
    input: UpdateUserSettingsInput,
    feedbackMessage?: string,
  ) => Promise<UserSettings | null>;
  readonly resetPreferences: (options?: {
    preserveSelectedLanguage?: boolean;
  }) => Promise<UserSettings | null>;
  readonly clearFeedback: () => void;
  readonly refresh: () => Promise<void>;
}

export function useUserSettings(settingsService: SettingsService): UserSettingsState {
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const savingRef = useRef(false);
  const requestIdRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    settingsService
      .getSettings()
      .then((loaded) => {
        if (!mountedRef.current || requestIdRef.current !== requestId) {
          return;
        }
        setSettings(loaded);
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
  }, [settingsService]);

  const refresh = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    if (mountedRef.current) {
      setIsLoading(true);
      setError(null);
    }

    try {
      const loaded = await settingsService.getSettings();
      if (mountedRef.current && requestIdRef.current === requestId) {
        setSettings(loaded);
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
  }, [settingsService]);

  const updateSettings = useCallback(
    async (
      input: UpdateUserSettingsInput,
      feedbackMessage = 'Preference saved.',
    ): Promise<UserSettings | null> => {
      if (savingRef.current) {
        return null;
      }

      savingRef.current = true;
      if (mountedRef.current) {
        setIsSaving(true);
        setError(null);
        setFeedback(null);
      }

      try {
        const updated = await settingsService.updateSettings(input);
        if (mountedRef.current) {
          setSettings(updated);
          setFeedback(feedbackMessage);
        }
        return updated;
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
    [settingsService],
  );

  const resetPreferences = useCallback(
    async (
      options: { preserveSelectedLanguage?: boolean } = { preserveSelectedLanguage: true },
    ): Promise<UserSettings | null> => {
      if (savingRef.current) {
        return null;
      }

      savingRef.current = true;
      if (mountedRef.current) {
        setIsSaving(true);
        setError(null);
        setFeedback(null);
      }

      try {
        const reset = await settingsService.resetPreferences(options);
        if (mountedRef.current) {
          setSettings(reset);
          setFeedback('Preferences reset to defaults.');
        }
        return reset;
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
    [settingsService],
  );

  const clearFeedback = useCallback(() => {
    setFeedback(null);
  }, []);

  return useMemo(
    () => ({
      settings,
      isLoading,
      hasLoaded,
      isSaving,
      error,
      feedback,
      updateSettings,
      resetPreferences,
      clearFeedback,
      refresh,
    }),
    [
      clearFeedback,
      error,
      feedback,
      hasLoaded,
      isLoading,
      isSaving,
      refresh,
      resetPreferences,
      settings,
      updateSettings,
    ],
  );
}
