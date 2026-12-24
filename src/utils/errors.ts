export type AppErrorCode =
  | 'UNKNOWN_ERROR'
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'DATABASE_ERROR'
  | 'DATABASE_INIT_ERROR'
  | 'MIGRATION_ERROR'
  | 'FOREIGN_KEY_ERROR'
  | 'INVALID_LANGUAGE'
  | 'NOT_IMPLEMENTED';

export interface AppErrorOptions {
  readonly code: AppErrorCode;
  readonly cause?: unknown;
  readonly details?: Record<string, unknown>;
}

export class AppError extends Error {
  public readonly code: AppErrorCode;
  public readonly cause?: unknown;
  public readonly details?: Record<string, unknown>;

  constructor(message: string, options: AppErrorOptions) {
    super(message);
    this.name = 'AppError';
    this.code = options.code;
    this.cause = options.cause;
    this.details = options.details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, { code: 'VALIDATION_ERROR', details });
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, { code: 'NOT_FOUND', details });
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AppError {
  constructor(message: string, details?: Record<string, unknown>, cause?: unknown) {
    super(message, { code: 'CONFLICT', details, cause });
    this.name = 'ConflictError';
  }
}

export class DatabaseError extends AppError {
  constructor(
    message: string,
    options?: {
      code?: Extract<
        AppErrorCode,
        'DATABASE_ERROR' | 'DATABASE_INIT_ERROR' | 'MIGRATION_ERROR' | 'FOREIGN_KEY_ERROR' | 'CONFLICT'
      >;
      cause?: unknown;
      details?: Record<string, unknown>;
    },
  ) {
    super(message, {
      code: options?.code ?? 'DATABASE_ERROR',
      cause: options?.cause,
      details: options?.details,
    });
    this.name = 'DatabaseError';
  }
}

export class InvalidLanguageError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, { code: 'INVALID_LANGUAGE', details });
    this.name = 'InvalidLanguageError';
  }
}

export class NotImplementedError extends AppError {
  constructor(feature: string) {
    super(`${feature} is not implemented yet.`, {
      code: 'NOT_IMPLEMENTED',
      details: { feature },
    });
    this.name = 'NotImplementedError';
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function getRawErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof (error as { message: unknown }).message === 'string'
  ) {
    return (error as { message: string }).message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'An unexpected error occurred.';
}

function getSqliteErrorCode(error: unknown): number | null {
  if (
    typeof error === 'object' &&
    error !== null &&
    'errcode' in error &&
    typeof (error as { errcode: unknown }).errcode === 'number'
  ) {
    return (error as { errcode: number }).errcode;
  }
  return null;
}

export function classifySqliteError(error: unknown, context: string): DatabaseError {
  if (error instanceof DatabaseError) {
    return error;
  }

  const rawMessage = getRawErrorMessage(error);
  const lower = rawMessage.toLowerCase();
  const errcode = getSqliteErrorCode(error);

  if (lower.includes('foreign key constraint') || errcode === 787) {
    return new DatabaseError(`${context}: referenced record does not exist or is still in use.`, {
      code: 'FOREIGN_KEY_ERROR',
      cause: error,
      details: { rawMessage },
    });
  }

  if (lower.includes('unique constraint') || errcode === 2067 || errcode === 1555) {
    return new DatabaseError(`${context}: a record with the same unique value already exists.`, {
      code: 'CONFLICT',
      cause: error,
      details: { rawMessage },
    });
  }

  return new DatabaseError(`${context}: ${rawMessage}`, {
    code: 'DATABASE_ERROR',
    cause: error,
    details: { rawMessage },
  });
}

export function normalizeError(error: unknown, fallbackMessage = 'Something went wrong.'): AppError {
  if (error instanceof AppError) {
    return error;
  }

  const message = getRawErrorMessage(error);
  return new AppError(message || fallbackMessage, {
    code: 'UNKNOWN_ERROR',
    cause: error,
  });
}

export function getUserFriendlyErrorMessage(error: unknown): string {
  const normalized = normalizeError(error);

  switch (normalized.code) {
    case 'DATABASE_INIT_ERROR':
      return 'Unable to initialize local storage. Please restart or retry.';
    case 'MIGRATION_ERROR':
      return 'Unable to update local database schema. Please try again.';
    case 'FOREIGN_KEY_ERROR':
      return 'The selected item references a record that is no longer available.';
    case 'CONFLICT':
      return normalized.message;
    case 'VALIDATION_ERROR':
    case 'INVALID_LANGUAGE':
    case 'NOT_FOUND':
    case 'NOT_IMPLEMENTED':
      return normalized.message;
    case 'DATABASE_ERROR':
      return 'A local database error occurred. Please try again.';
    default:
      return normalized.message || 'An unexpected error occurred.';
  }
}
