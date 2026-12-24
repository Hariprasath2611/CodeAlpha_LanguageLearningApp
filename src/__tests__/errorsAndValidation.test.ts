import {
  AppError,
  DatabaseError,
  InvalidLanguageError,
  ValidationError,
  assertNonEmptyString,
  assertNonNegativeInteger,
  assertPositiveInteger,
  assertValidId,
  assertValidLanguageCode,
  classifySqliteError,
  getUserFriendlyErrorMessage,
  isAppError,
  isIsoDateString,
  normalizeError,
} from '../utils';

describe('Error handling and validation utilities', () => {
  it('classifies SQLite constraint errors accurately', () => {
    const fkErr = classifySqliteError(new Error('FOREIGN KEY constraint failed'), 'Insert course');
    expect(fkErr).toBeInstanceOf(DatabaseError);
    expect(fkErr.code).toBe('FOREIGN_KEY_ERROR');

    const uniqueErr = classifySqliteError(
      new Error('UNIQUE constraint failed: languages.code'),
      'Create language',
    );
    expect(uniqueErr.code).toBe('CONFLICT');

    const genericErr = classifySqliteError(new Error('disk I/O error'), 'Query');
    expect(genericErr.code).toBe('DATABASE_ERROR');
  });

  it('normalizes unknown errors and produces user-friendly messages', () => {
    const appErr = new InvalidLanguageError('Language is inactive.');
    expect(isAppError(appErr)).toBe(true);
    expect(normalizeError(appErr)).toBe(appErr);
    expect(getUserFriendlyErrorMessage(appErr)).toBe('Language is inactive.');

    const normalized = normalizeError('boom');
    expect(normalized).toBeInstanceOf(AppError);
    expect(normalized.code).toBe('UNKNOWN_ERROR');

    const initErr = new DatabaseError('low level details', { code: 'DATABASE_INIT_ERROR' });
    expect(getUserFriendlyErrorMessage(initErr)).toMatch(/initialize local storage/i);
  });

  it('validates strings, identifiers, language codes, integers, and ISO dates', () => {
    expect(assertNonEmptyString('  hola  ', 'term')).toBe('hola');
    expect(() => assertNonEmptyString('', 'term')).toThrow(ValidationError);

    expect(assertValidId('lang-es_01')).toBe('lang-es_01');
    expect(() => assertValidId('bad id with spaces')).toThrow(ValidationError);

    expect(assertValidLanguageCode('  EN-US ')).toBe('en-us');
    expect(() => assertValidLanguageCode('123')).toThrow(ValidationError);

    expect(assertNonNegativeInteger(0, 'sortOrder')).toBe(0);
    expect(() => assertNonNegativeInteger(-1, 'sortOrder')).toThrow(ValidationError);

    expect(assertPositiveInteger(1, 'dailyGoalMinutes')).toBe(1);
    expect(() => assertPositiveInteger(0, 'dailyGoalMinutes')).toThrow(ValidationError);

    expect(isIsoDateString('2026-12-24T06:00:00.000Z')).toBe(true);
    expect(isIsoDateString('not-a-date')).toBe(false);
    expect(isIsoDateString('')).toBe(false);
  });
});
