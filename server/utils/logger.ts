type LogLevel = 'info' | 'warn' | 'error' | 'debug';

interface LogContext {
  service: string;
  action?: string;
  workplaceId?: number;
  shiftId?: number;
  employeeId?: number;
  [key: string]: any;
}

/**
 * Emoji mapping per log level.
 * Helps quick visual identification in logs.
 */
const LOG_EMOJI: Record<LogLevel, string> = {
  info: 'ℹ️',
  warn: '⚠️',
  error: '❌',
  debug: '🐞',
};

/**
 * Centralized logger.
 * Can be easily replaced with Winston / Pino later.
 */
const log = (
  level: LogLevel,
  message: string,
  context?: LogContext
) => {
  const payload = {
    timestamp: new Date().toISOString(),
    level,
    message: `${LOG_EMOJI[level]}  ${message}`,
    ...context,
  };

  switch (level) {
    case 'error':
      console.error(payload);
      break;
    case 'warn':
      console.warn(payload);
      break;
    default:
      console.log(payload);
  }
};

export const logger = {
  info: (message: string, context?: LogContext) =>
    log('info', message, context),

  warn: (message: string, context?: LogContext) =>
    log('warn', message, context),

  error: (message: string, context?: LogContext) =>
    log('error', message, context),

  debug: (message: string, context?: LogContext) =>
    log('debug', message, context),
};
