import { afterEach, describe, expect, it, vi } from 'vitest';

import { defaultRuntime } from '../src/runtime';

function stubBrowser(url: string, storage: Record<string, string> = {}) {
  const { hostname, search } = new URL(url);
  vi.stubGlobal('document', {});
  vi.stubGlobal('location', { hostname, search });
  vi.stubGlobal('localStorage', { getItem: (key: string) => storage[key] ?? null });
}

describe('defaultRuntime', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('브라우저 밖에서는 browserHostname이 undefined다', () => {
    expect(defaultRuntime().browserHostname).toBeUndefined();
  });

  it('브라우저에서는 location.hostname을 쓴다', () => {
    stubBrowser('http://192.168.0.10:5173/');
    expect(defaultRuntime().browserHostname).toBe('192.168.0.10');
  });

  it('URL 쿼리가 localStorage보다 우선한다', () => {
    stubBrowser('https://example.com/?develog=API:*', { develog: 'DB' });
    expect(defaultRuntime().readSwitch('develog')).toBe('API:*');
  });

  it('값 없는 쿼리는 *로 읽는다', () => {
    stubBrowser('https://example.com/?develog');
    expect(defaultRuntime().readSwitch('develog')).toBe('*');
  });

  it('쿼리가 없으면 localStorage를 읽는다', () => {
    stubBrowser('https://example.com/', { develog: 'DB' });
    expect(defaultRuntime().readSwitch('develog')).toBe('DB');
  });

  it('localStorage 접근이 예외를 던져도 undefined로 넘어간다', () => {
    stubBrowser('https://example.com/');
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('SecurityError');
      },
    });
    expect(defaultRuntime().readSwitch('develog')).toBeUndefined();
  });

  it('브라우저 밖에서는 localStorage에 접근하지 않는다', () => {
    let touched = false;
    vi.stubGlobal('localStorage', {
      getItem: () => {
        touched = true;
        return 'API';
      },
    });
    expect(defaultRuntime().readSwitch('develog')).toBeUndefined();
    expect(touched).toBe(false);
  });

  it('브라우저 밖에서는 대문자 환경 변수를 읽는다', () => {
    vi.stubEnv('MYAPP_LOG', 'API');
    expect(defaultRuntime().readSwitch('myapp:log')).toBe('API');
  });

  it('빈 값은 스위치가 없는 것으로 본다', () => {
    vi.stubEnv('DEVELOG', '');
    expect(defaultRuntime().readSwitch('develog')).toBeUndefined();
  });
});
