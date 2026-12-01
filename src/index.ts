import { createLoggerWith } from './logger';
import { defaultRuntime } from './runtime';
import type { Logger, LoggerOptions } from './types';

export { detectEnvironment } from './environment';
export type {
  Environment,
  LogLevel,
  LogMethod,
  Logger,
  LoggerOptions,
  TimestampFormat,
} from './types';

/**
 * 로거를 만든다. 활성 여부·필터·레벨은 이 시점에 한 번 결정된다.
 * @example
 * const logger = createLogger({ enabled: import.meta.env.DEV });
 * const api = logger.namespace('API');
 * api.info('GET /users', response);
 */
export function createLogger(options?: LoggerOptions): Logger {
  return createLoggerWith(defaultRuntime(), options);
}

/** 기본 옵션으로 만든 로거. 쓰지 않으면 번들에서 제거된다. */
export const develog: Logger = /* @__PURE__ */ createLogger();
