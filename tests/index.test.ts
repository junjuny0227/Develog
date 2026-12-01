import { afterEach, describe, expect, it, vi } from 'vitest';

import * as api from '../src/index';

describe('공개 API', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('createLogger, develog, detectEnvironment만 내보낸다', () => {
    expect(new Set(Object.keys(api))).toEqual(
      new Set(['createLogger', 'detectEnvironment', 'develog']),
    );
  });

  it('기본 develog는 브라우저 밖에서 꺼져 있다', () => {
    expect(api.develog.enabled).toBe(false);
  });

  it('createLogger는 진짜 console로 출력한다', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    api.createLogger({ enabled: true }).namespace('API').log('hi');
    expect(log).toHaveBeenCalledWith('[develog:API]', 'hi');
  });

  it('createLogger는 DEVELOG 환경 변수를 런타임 스위치로 읽는다', () => {
    vi.stubEnv('DEVELOG', 'API');
    const logger = api.createLogger();
    expect(logger.namespace('API').enabled).toBe(true);
    expect(logger.namespace('DB').enabled).toBe(false);
  });
});
