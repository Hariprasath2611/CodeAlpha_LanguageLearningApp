export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface Logger {
  debug(message: string, meta?: Record<string, unknown>): void;
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
}

const maybeGlobalDev = (globalThis as { __DEV__?: boolean }).__DEV__;
const isDev =
  typeof maybeGlobalDev === 'boolean' ? maybeGlobalDev : process.env.NODE_ENV !== 'production';

function emit(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
  if (!isDev && (level === 'debug' || level === 'info')) {
    return;
  }
  const prefix = `[LanguageLearningApp:${level.toUpperCase()}]`;
  const args = meta ? [prefix, message, meta] : [prefix, message];

  switch (level) {
    case 'debug':
      console.debug(...args);
      break;
    case 'info':
      console.info(...args);
      break;
    case 'warn':
      console.warn(...args);
      break;
    case 'error':
      console.error(...args);
      break;
  }
}

export const logger: Logger = {
  debug: (message, meta) => emit('debug', message, meta),
  info: (message, meta) => emit('info', message, meta),
  warn: (message, meta) => emit('warn', message, meta),
  error: (message, meta) => emit('error', message, meta),
};
