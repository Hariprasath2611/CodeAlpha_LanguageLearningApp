import { useCallback, useEffect, useRef, useState } from 'react';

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

  useEffect(() => {
    let active = true;

    settingsService
      .getSettings()
      .then((loaded) => {
        if (!active) {
          return;
        }
        setSettings(loaded);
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
  }, [settingsService]);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const loaded = await settingsService.getSettings();
      setSettings(loaded);
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setIsLoading(false);
      setHasLoaded(true);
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
      setIsSaving(true);
      setError(null);
      setFeedback(null);

      try {
        const updated = await settingsService.updateSettings(input);
        setSettings(updated);
        setFeedback(feedbackMessage);
        return updated;
      } catch (err) {
        setError(getUserFriendlyErrorMessage(err));
        return null;
      } finally {
        savingRef.current = false;
        setIsSaving(false);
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
      setIsSaving(true);
      setError(null);
      setFeedback(null);

      try {
        const reset = await settingsService.resetPreferences(options);
        setSettings(reset);
        setFeedback('Preferences reset to defaults.');
        return reset;
      } catch (err) {
        setError(getUserFriendlyErrorMessage(err));
        return null;
      } finally {
        savingRef.current = false;
        setIsSaving(false);
      }
    },
    [settingsService],
  );

  const clearFeedback = useCallback(() => {
    setFeedback(null);
  }, []);

  return {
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
  };
}
