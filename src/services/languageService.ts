import type {
  CreateLanguageInput,
  Language,
  UpdateLanguageInput,
} from '../models';
import type { LanguageRepository, UserSettingsRepository } from '../repositories';
import {
  InvalidLanguageError,
  assertNonEmptyString,
  logger,
  normalizeLanguageCode,
} from '../utils';

export interface SelectedLanguageResolution {
  readonly language: Language | null;
  readonly wasInvalidSelectionCleared: boolean;
  readonly reason: 'none' | 'missing' | 'inactive' | null;
}

export interface ListLanguagesOptions {
  readonly includeInactive?: boolean;
}

export class LanguageService {
  constructor(
    private readonly languageRepository: LanguageRepository,
    private readonly userSettingsRepository: UserSettingsRepository,
  ) {}

  async listLanguages(options: ListLanguagesOptions = {}): Promise<Language[]> {
    if (options.includeInactive) {
      return this.languageRepository.getAll();
    }
    return this.languageRepository.getActive();
  }

  async getLanguageById(id: string): Promise<Language | null> {
    if (typeof id !== 'string' || id.trim().length === 0) {
      return null;
    }
    return this.languageRepository.getById(id.trim());
  }

  async getLanguageByCode(code: string): Promise<Language | null> {
    if (typeof code !== 'string' || code.trim().length === 0) {
      return null;
    }
    return this.languageRepository.getByCode(normalizeLanguageCode(code));
  }

  /**
   * Resolves a language either by its primary ID or its normalized ISO/BCP-47 code.
   */
  async identifyLanguage(identifier: string): Promise<Language | null> {
    if (typeof identifier !== 'string' || identifier.trim().length === 0) {
      return null;
    }

    const trimmed = identifier.trim();
    const byId = await this.languageRepository.getById(trimmed);
    if (byId) {
      return byId;
    }

    return this.languageRepository.getByCode(normalizeLanguageCode(trimmed));
  }

  /**
   * Restores the persisted language selection from SQLite.
   * If the stored ID no longer exists or refers to an inactive language,
   * clears the stale setting safely so the app can prompt the user to re-select.
   */
  async resolveSelectedLanguage(): Promise<SelectedLanguageResolution> {
    const selectedId = await this.userSettingsRepository.getSelectedLanguageId();
    if (!selectedId) {
      return {
        language: null,
        wasInvalidSelectionCleared: false,
        reason: 'none',
      };
    }

    const language = await this.languageRepository.getById(selectedId);
    if (!language) {
      logger.warn('Persisted language ID was not found; clearing selection', { selectedId });
      await this.userSettingsRepository.clearSelectedLanguage();
      return {
        language: null,
        wasInvalidSelectionCleared: true,
        reason: 'missing',
      };
    }

    if (!language.isActive) {
      logger.warn('Persisted language is inactive; clearing selection', {
        selectedId,
        code: language.code,
      });
      await this.userSettingsRepository.clearSelectedLanguage();
      return {
        language: null,
        wasInvalidSelectionCleared: true,
        reason: 'inactive',
      };
    }

    return {
      language,
      wasInvalidSelectionCleared: false,
      reason: null,
    };
  }

  async getSelectedLanguage(): Promise<Language | null> {
    const resolution = await this.resolveSelectedLanguage();
    return resolution.language;
  }

  async selectLanguage(languageId: string): Promise<Language> {
    const validId = assertNonEmptyString(languageId, 'languageId');
    const language = await this.languageRepository.getById(validId);

    if (!language) {
      throw new InvalidLanguageError(`Language "${validId}" does not exist.`, {
        languageId: validId,
      });
    }

    if (!language.isActive) {
      throw new InvalidLanguageError(
        `Language "${language.name}" (${language.code}) is currently inactive and cannot be selected.`,
        { languageId: validId, code: language.code },
      );
    }

    await this.userSettingsRepository.setSelectedLanguageId(language.id);
    logger.info('Selected learning language persisted', {
      languageId: language.id,
      code: language.code,
    });
    return language;
  }

  async selectLanguageByCode(code: string): Promise<Language> {
    const rawCode = assertNonEmptyString(code, 'code');
    const normalized = normalizeLanguageCode(rawCode);
    const language = await this.languageRepository.getByCode(normalized);

    if (!language) {
      throw new InvalidLanguageError(`Language code "${rawCode}" is not supported.`, {
        code: normalized,
      });
    }

    return this.selectLanguage(language.id);
  }

  async clearSelectedLanguage(): Promise<void> {
    await this.userSettingsRepository.clearSelectedLanguage();
  }

  async createLanguage(input: CreateLanguageInput): Promise<Language> {
    return this.languageRepository.create(input);
  }

  async updateLanguage(id: string, input: UpdateLanguageInput): Promise<Language> {
    const updated = await this.languageRepository.update(id, input);
    if (!updated.isActive) {
      const selectedId = await this.userSettingsRepository.getSelectedLanguageId();
      if (selectedId === updated.id) {
        await this.userSettingsRepository.clearSelectedLanguage();
      }
    }
    return updated;
  }

  async deleteLanguage(id: string): Promise<boolean> {
    return this.languageRepository.delete(id);
  }
}
