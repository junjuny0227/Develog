import { describe, expect, it } from 'vitest';

import { createLoggerWith } from '../src/logger';
import { fakeRuntime } from './helpers';

describe('활성 여부', () => {
  it('enabled: true면 출력한다', () => {
    const runtime = fakeRuntime();
    const logger = createLoggerWith(runtime, { enabled: true });
    logger.log('hi', 1);
    expect(logger.enabled).toBe(true);
    expect(runtime.calls).toEqual([
      expect.objectContaining({ method: 'log', args: ['[develog]', 'hi', 1] }),
    ]);
  });

  it('enabled: false면 어떤 메서드도 출력하지 않는다', () => {
    const runtime = fakeRuntime();
    const logger = createLoggerWith(runtime, { enabled: false });
    logger.log('x');
    logger.error('x');
    logger.group('x');
    logger.groupEnd();
    logger.table([]);
    logger.time();
    logger.timeEnd();
    logger.count();
    logger.assert(false, 'x');
    expect(logger.enabled).toBe(false);
    expect(runtime.calls).toEqual([]);
  });

  it('enabled 함수는 생성 시 한 번 평가한다', () => {
    let count = 0;
    const logger = createLoggerWith(fakeRuntime(), {
      enabled: () => {
        count += 1;
        return true;
      },
    });
    logger.log('a');
    logger.log('b');
    expect(logger.enabled).toBe(true);
    expect(count).toBe(1);
  });

  it.each([
    ['localhost', true],
    ['192.168.0.10', true],
    ['dev.example.com', true],
    ['stage.example.com', true],
    ['www.example.com', false],
    ['example.com', false],
  ])('enabled를 생략하면 브라우저 hostname %s에서 %s다', (hostname, expected) => {
    const logger = createLoggerWith(fakeRuntime({ browserHostname: hostname }), {});
    expect(logger.enabled).toBe(expected);
  });

  it('enabled를 생략하면 브라우저 밖에서는 꺼진다', () => {
    expect(createLoggerWith(fakeRuntime(), {}).enabled).toBe(false);
  });
});

describe('런타임 스위치', () => {
  it('스위치 값이 있으면 enabled: false여도 켜고 그 값을 필터로 쓴다', () => {
    const runtime = fakeRuntime({ readSwitch: (key) => (key === 'develog' ? 'API' : undefined) });
    const logger = createLoggerWith(runtime, { enabled: false, filter: 'DB' });
    expect(logger.enabled).toBe(true);
    expect(logger.namespace('API').enabled).toBe(true);
    expect(logger.namespace('DB').enabled).toBe(false);
  });

  it('runtimeSwitch로 키 이름을 바꾼다', () => {
    const keys: string[] = [];
    createLoggerWith(
      fakeRuntime({
        readSwitch: (key) => {
          keys.push(key);
          return undefined;
        },
      }),
      { runtimeSwitch: 'myapp:log' },
    );
    expect(keys).toEqual(['myapp:log']);
  });

  it('runtimeSwitch: false면 스위치를 읽지 않는다', () => {
    const logger = createLoggerWith(fakeRuntime({ readSwitch: () => '*' }), {
      enabled: false,
      runtimeSwitch: false,
    });
    expect(logger.enabled).toBe(false);
  });
});

describe('호출 위치 보존', () => {
  it.each(['log', 'info', 'warn', 'error', 'debug', 'trace', 'group', 'groupCollapsed'] as const)(
    '%s는 라이브러리 함수를 거치지 않고 console을 직접 호출한다',
    (method) => {
      const runtime = fakeRuntime();
      const logger = createLoggerWith(runtime, { enabled: true });
      logger[method]('x');
      const stack = runtime.calls[0]?.stack ?? '';
      expect(stack).toContain('logger.test.ts');
      expect(stack).not.toMatch(/[/\\]src[/\\]logger\.ts/);
    },
  );
});

describe('네임스페이스', () => {
  it('태그에 전체 이름이 들어가고 중첩된다', () => {
    const runtime = fakeRuntime();
    const api = createLoggerWith(runtime, { enabled: true }).namespace('API');
    const user = api.namespace('User');
    api.info('a');
    user.info('b');
    expect(api.name).toBe('API');
    expect(user.name).toBe('API:User');
    expect(runtime.calls.map((call) => call.args[0])).toEqual([
      '[develog:API]',
      '[develog:API:User]',
    ]);
  });

  it('같은 이름이면 같은 인스턴스다', () => {
    const root = createLoggerWith(fakeRuntime(), { enabled: true });
    expect(root.namespace('API')).toBe(root.namespace('API'));
  });

  it('filter를 통과하지 못한 네임스페이스는 출력하지 않고, 루트는 필터와 무관하다', () => {
    const runtime = fakeRuntime();
    const root = createLoggerWith(runtime, { enabled: true, filter: 'API:*,-API:Noisy' });
    root.log('root');
    root.namespace('API').namespace('User').log('user');
    root.namespace('API').namespace('Noisy').log('noisy');
    root.namespace('DB').log('db');
    expect(runtime.calls.map((call) => call.args[1])).toEqual(['root', 'user']);
    expect(root.namespace('DB').enabled).toBe(false);
  });

  it('prefix 옵션이 자식에게 이어진다', () => {
    const runtime = fakeRuntime();
    createLoggerWith(runtime, { enabled: true, prefix: 'app' }).namespace('API').log('x');
    expect(runtime.calls[0]?.args[0]).toBe('[app:API]');
  });
});

describe('레벨', () => {
  it('warn이면 debug/info 메서드는 출력하지 않는다', () => {
    const runtime = fakeRuntime();
    const logger = createLoggerWith(runtime, { enabled: true, level: 'warn' });
    logger.debug('d');
    logger.trace('t');
    logger.log('l');
    logger.info('i');
    logger.group('g');
    logger.groupEnd();
    logger.count();
    logger.warn('w');
    logger.error('e');
    logger.assert(false, 'a');
    expect(runtime.calls.map((call) => call.method)).toEqual(['warn', 'error', 'assert']);
  });

  it('silent면 비활성으로 본다', () => {
    expect(createLoggerWith(fakeRuntime(), { enabled: true, level: 'silent' }).enabled).toBe(false);
  });

  it('자식은 부모의 레벨을 따른다', () => {
    const runtime = fakeRuntime();
    createLoggerWith(runtime, { enabled: true, level: 'error' }).namespace('API').warn('w');
    expect(runtime.calls).toEqual([]);
  });
});

describe('타임스탬프와 색', () => {
  it('타임스탬프는 메서드를 꺼내는 순간의 시각이다', () => {
    const runtime = fakeRuntime();
    const logger = createLoggerWith(runtime, { enabled: true, timestamp: true });
    logger.log('a');
    runtime.setTime(new Date(2026, 11, 1, 9, 5, 8, 500));
    logger.log('b');
    expect(runtime.calls.map((call) => call.args[0])).toEqual([
      '[develog] 09:05:07.042',
      '[develog] 09:05:08.500',
    ]);
  });

  it('color: true면 %c 태그와 스타일을 붙인다', () => {
    const runtime = fakeRuntime();
    createLoggerWith(runtime, { enabled: true, color: true }).namespace('API').log('x');
    const [format, style, message] = runtime.calls[0]?.args ?? [];
    expect(format).toBe('%c[develog:API]');
    expect(style).toMatch(/^color: #fff; background: #[0-9a-f]{6};/);
    expect(message).toBe('x');
  });

  it('color를 생략하면 브라우저에서만 색을 쓴다', () => {
    const browser = fakeRuntime({ browserHostname: 'localhost' });
    createLoggerWith(browser, {}).log('x');
    expect(browser.calls[0]?.args[0]).toBe('%c[develog]');
  });
});

describe('라벨 메서드', () => {
  it('time/timeLog/timeEnd 라벨에는 타임스탬프가 들어가지 않는다', () => {
    const runtime = fakeRuntime();
    const logger = createLoggerWith(runtime, { enabled: true, timestamp: true, color: true });
    logger.time('t');
    runtime.setTime(new Date(2026, 11, 1, 9, 5, 9));
    logger.timeLog('t', 1);
    logger.timeEnd('t');
    expect(runtime.calls.map((call) => call.args)).toEqual([
      ['[develog] t'],
      ['[develog] t', 1],
      ['[develog] t'],
    ]);
  });

  it('라벨을 생략한 count는 네임스페이스마다 따로 센다', () => {
    const runtime = fakeRuntime();
    const root = createLoggerWith(runtime, { enabled: true });
    root.namespace('A').count();
    root.namespace('B').count();
    root.namespace('B').countReset();
    expect(runtime.calls.map((call) => call.args)).toEqual([
      ['[develog:A] default'],
      ['[develog:B] default'],
      ['[develog:B] default'],
    ]);
  });
});

describe('그 외 메서드', () => {
  it('table은 태그를 출력한 뒤 표를 출력한다', () => {
    const runtime = fakeRuntime();
    const logger = createLoggerWith(runtime, { enabled: true });
    logger.table([{ a: 1 }], ['a']);
    logger.table([{ a: 1 }]);
    expect(runtime.calls.map((call) => [call.method, call.args])).toEqual([
      ['log', ['[develog]']],
      ['table', [[{ a: 1 }], ['a']]],
      ['log', ['[develog]']],
      ['table', [[{ a: 1 }]]],
    ]);
  });

  it('assert는 조건 뒤에 태그를 붙인다', () => {
    const runtime = fakeRuntime();
    createLoggerWith(runtime, { enabled: true }).assert(false, 'boom');
    expect(runtime.calls[0]?.args).toEqual([false, '[develog]', 'boom']);
  });

  it('groupEnd는 인자 없이 호출한다', () => {
    const runtime = fakeRuntime();
    createLoggerWith(runtime, { enabled: true }).groupEnd();
    expect(runtime.calls[0]).toEqual(expect.objectContaining({ method: 'groupEnd', args: [] }));
  });

  it('꺼진 로거의 메서드도 호출할 수 있고 구조 분해해도 동작한다', () => {
    const runtime = fakeRuntime();
    const { log } = createLoggerWith(runtime, { enabled: false });
    expect(() => log('x')).not.toThrow();
    expect(runtime.calls).toEqual([]);
  });
});
