import type { TimestampFormat } from './types';

/** 출력과 라벨 키에 쓰는 태그: `[develog]`, `[develog:API:User]` */
export function tagOf(prefix: string, name: string): string {
  return name ? `[${prefix}:${name}]` : `[${prefix}]`;
}

const pad = (value: number, size = 2): string => String(value).padStart(size, '0');

export function formatTimestamp(date: Date, format: TimestampFormat): string {
  if (typeof format === 'function') return format(date);
  if (format === 'iso') return date.toISOString();
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`;
}

/**
 * 태그 배지 배경색. 흰 글씨와의 WCAG 대비가 모두 4.5:1 이상이라 밝은·어두운 devtools 테마
 * 어디서나 읽힌다. 글자색만 바꾸는 방식은 어두운 배경에서 1.5:1까지 떨어져서 버렸다.
 */
export const BADGE_COLORS: readonly string[] = [
  '#b91c1c',
  '#c2410c',
  '#b45309',
  '#4d7c0f',
  '#15803d',
  '#047857',
  '#0f766e',
  '#0e7490',
  '#0369a1',
  '#1d4ed8',
  '#4338ca',
  '#6d28d9',
  '#7e22ce',
  '#a21caf',
  '#be185d',
  '#be123c',
];

/** 이름 해시로 고른 고정 배지 색 */
export function namespaceColor(key: string): string {
  let hash = 0;
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) | 0;
  }
  return BADGE_COLORS[Math.abs(hash) % BADGE_COLORS.length] ?? '#1d4ed8';
}

/** console 메서드 앞에 바인딩할 인자 */
export function prefixArgs(
  tag: string,
  timestamp: string | undefined,
  color: string | undefined,
): string[] {
  const stamp = timestamp ? ` ${timestamp}` : '';
  if (!color) return [`${tag}${stamp}`];
  const badge = `color: #fff; background: ${color}; border-radius: 3px; padding: 0 4px; font-weight: bold`;
  if (!timestamp) return [`%c${tag}`, badge];
  return [`%c${tag}%c${stamp}`, badge, 'color: inherit; background: none; font-weight: normal'];
}
