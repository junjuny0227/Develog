import { describe, expect, it } from 'vitest';

import { createFilter } from '../src/filter';

describe('createFilter', () => {
  it('필터가 없거나 비어 있으면 모든 이름을 통과시킨다', () => {
    expect(createFilter(undefined)('API')).toBe(true);
    expect(createFilter('')('API')).toBe(true);
    expect(createFilter('  , ')('API')).toBe(true);
  });

  it('정확한 이름만 통과시킨다', () => {
    const matches = createFilter('API');
    expect(matches('API')).toBe(true);
    expect(matches('API:User')).toBe(false);
    expect(matches('APIX')).toBe(false);
  });

  it('쉼표와 공백으로 여러 패턴을 받는다', () => {
    const matches = createFilter('API, DB  Cache');
    expect(['API', 'DB', 'Cache', 'UI'].map(matches)).toEqual([true, true, true, false]);
  });

  it('X:*는 X 자신과 모든 하위 네임스페이스를 통과시킨다', () => {
    const matches = createFilter('API:*');
    expect(matches('API')).toBe(true);
    expect(matches('API:User')).toBe(true);
    expect(matches('API:User:Auth')).toBe(true);
    expect(matches('APIX')).toBe(false);
  });

  it('*는 이름 중간에서도 와일드카드로 동작한다', () => {
    const matches = createFilter('*:Auth');
    expect(matches('API:Auth')).toBe(true);
    expect(matches('Auth')).toBe(false);
  });

  it('-로 시작하는 패턴은 제외하며 포함보다 우선한다', () => {
    const matches = createFilter('API:*,-API:Noisy');
    expect(matches('API:User')).toBe(true);
    expect(matches('API:Noisy')).toBe(false);
    expect(matches('API:Noisy:Child')).toBe(true);
  });

  it('제외 패턴만 있으면 나머지를 모두 통과시킨다', () => {
    const matches = createFilter('-DB:*');
    expect(matches('API')).toBe(true);
    expect(matches('DB:Query')).toBe(false);
  });

  it('정규식 특수문자는 글자 그대로 비교한다', () => {
    const matches = createFilter('a.b');
    expect(matches('a.b')).toBe(true);
    expect(matches('axb')).toBe(false);
  });
});
