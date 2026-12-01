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

/** 이름 해시로 고른 고정 색. 밝은·어두운 devtools 테마 모두에서 읽히는 채도·명도를 쓴다. */
export function namespaceColor(key: string): string {
  let hash = 0;
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) | 0;
  }
  return `hsl(${Math.abs(hash) % 360} 65% 45%)`;
}

/** console 메서드 앞에 바인딩할 인자 */
export function prefixArgs(
  tag: string,
  timestamp: string | undefined,
  color: string | undefined,
): string[] {
  const stamp = timestamp ? ` ${timestamp}` : '';
  if (!color) return [`${tag}${stamp}`];
  const tagStyle = `color: ${color}; font-weight: bold`;
  if (!timestamp) return [`%c${tag}`, tagStyle];
  return [`%c${tag}%c${stamp}`, tagStyle, 'color: inherit; font-weight: normal'];
}
