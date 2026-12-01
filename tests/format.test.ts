import { describe, expect, it } from 'vitest';

import { BADGE_COLORS, formatTimestamp, namespaceColor, prefixArgs, tagOf } from '../src/format';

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

  it('배지 팔레트 중 하나를 고른다', () => {
    expect(BADGE_COLORS).toContain(namespaceColor('API'));
  });

  // 배지는 흰 글씨를 얹으므로 devtools 테마와 상관없이 이 대비만 맞으면 읽힌다.
  it.each(BADGE_COLORS)('배지 색 %s는 흰 글씨와 WCAG 대비 4.5:1 이상이다', (color) => {
    expect(contrastWithWhite(color)).toBeGreaterThanOrEqual(4.5);
  });
});

function contrastWithWhite(hex: string): number {
  const channels = [1, 3, 5].map((start) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const [r = 0, g = 0, b = 0] = channels;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (luminance + 0.05);
}

describe('prefixArgs', () => {
  it('색이 없으면 문자열 하나다', () => {
    expect(prefixArgs('[develog:API]', undefined, undefined)).toEqual(['[develog:API]']);
    expect(prefixArgs('[develog:API]', '09:05:07.042', undefined)).toEqual([
      '[develog:API] 09:05:07.042',
    ]);
  });

  const badge =
    'color: #fff; background: #1d4ed8; border-radius: 3px; padding: 0 4px; font-weight: bold';

  it('색이 있으면 태그를 흰 글씨 배지로 그린다', () => {
    expect(prefixArgs('[develog:API]', undefined, '#1d4ed8')).toEqual(['%c[develog:API]', badge]);
  });

  it('색과 타임스탬프가 함께면 타임스탬프는 배지 밖에 둔다', () => {
    expect(prefixArgs('[develog:API]', '09:05:07.042', '#1d4ed8')).toEqual([
      '%c[develog:API]%c 09:05:07.042',
      badge,
      'color: inherit; background: none; font-weight: normal',
    ]);
  });
});
