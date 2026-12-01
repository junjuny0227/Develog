import { vi } from 'vitest';

import type { ConsoleLike, Runtime } from '../src/runtime';

export interface ConsoleCall {
  method: string;
  args: unknown[];
  stack: string;
}

const METHODS = [
  'log',
  'info',
  'warn',
  'error',
  'debug',
  'trace',
  'group',
  'groupCollapsed',
  'groupEnd',
  'table',
  'time',
  'timeLog',
  'timeEnd',
  'count',
  'countReset',
  'assert',
] as const;

export interface FakeRuntime extends Runtime {
  calls: ConsoleCall[];
  setTime(date: Date): void;
}

/** 호출 인자와 그 순간의 스택을 기록하는 가짜 Runtime */
export function fakeRuntime(overrides: Partial<Omit<Runtime, 'console'>> = {}): FakeRuntime {
  const calls: ConsoleCall[] = [];
  let current = new Date(2026, 11, 1, 9, 5, 7, 42);
  const fakeConsole = Object.fromEntries(
    METHODS.map((method) => [
      method,
      vi.fn((...args: unknown[]) => {
        calls.push({ method, args, stack: new Error('stack').stack ?? '' });
      }),
    ]),
  ) as unknown as ConsoleLike;

  return {
    console: fakeConsole,
    now: () => current,
    browserHostname: undefined,
    readSwitch: () => undefined,
    ...overrides,
    calls,
    setTime(date) {
      current = date;
    },
  };
}
