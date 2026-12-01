import { describe, expect, it } from 'vitest';

import { formatTimestamp, namespaceColor, prefixArgs, tagOf } from '../src/format';

describe('tagOf', () => {
  it('루트는 prefix만, 네임스페이스는 prefix:이름이다', () => {
    expect(tagOf('develog', '')).toBe('[develog]');
    expect(tagOf('develog', 'API:User')).toBe('[develog:API:User]');
  });
});

describe('formatTimestamp', () => {
  const date = new Date(2026, 11, 1, 9, 5, 7, 42);

  it('time은 로컬 시각 HH:MM:SS.mmm이다', () => {
    expect(formatTimestamp(date, 'time')).toBe('09:05:07.042');
  });

  it('iso는 ISO 8601 문자열이다', () => {
    expect(formatTimestamp(date, 'iso')).toBe(date.toISOString());
  });

  it('함수를 넘기면 그 결과를 쓴다', () => {
    expect(formatTimestamp(date, (d) => String(d.getTime()))).toBe(String(date.getTime()));
  });
});

describe('namespaceColor', () => {
  it('같은 이름에는 항상 같은 색을 준다', () => {
    expect(namespaceColor('API')).toBe(namespaceColor('API'));
  });

  it('다른 이름에는 대체로 다른 색을 준다', () => {
    const colors = new Set(['API', 'DB', 'UI', 'Store', 'Auth'].map(namespaceColor));
    expect(colors.size).toBeGreaterThan(3);
  });

  it('hsl 색상 문자열이다', () => {
    expect(namespaceColor('API')).toMatch(/^hsl\(\d{1,3} 65% 45%\)$/);
  });
});

describe('prefixArgs', () => {
  it('색이 없으면 문자열 하나다', () => {
    expect(prefixArgs('[develog:API]', undefined, undefined)).toEqual(['[develog:API]']);
    expect(prefixArgs('[develog:API]', '09:05:07.042', undefined)).toEqual([
      '[develog:API] 09:05:07.042',
    ]);
  });

  it('색이 있으면 %c 서식과 스타일을 붙인다', () => {
    expect(prefixArgs('[develog:API]', undefined, 'hsl(1 65% 45%)')).toEqual([
      '%c[develog:API]',
      'color: hsl(1 65% 45%); font-weight: bold',
    ]);
  });

  it('색과 타임스탬프가 함께면 타임스탬프에는 색을 입히지 않는다', () => {
    expect(prefixArgs('[develog:API]', '09:05:07.042', 'hsl(1 65% 45%)')).toEqual([
      '%c[develog:API]%c 09:05:07.042',
      'color: hsl(1 65% 45%); font-weight: bold',
      'color: inherit; font-weight: normal',
    ]);
  });
});
