/** 네임스페이스 이름이 필터를 통과하는지 판단하는 함수 */
export type NamespaceFilter = (name: string) => boolean;

/**
 * `debug` 패키지와 같은 문법의 필터 문자열을 매처로 바꾼다.
 * - 쉼표·공백으로 패턴을 구분하고, `*`는 와일드카드다.
 * - `X:*`는 `X` 자신과 그 하위 네임스페이스를 모두 포함한다.
 * - `-`로 시작하는 패턴은 제외이며 포함보다 우선한다. 포함 패턴이 없으면 나머지를 모두 통과시킨다.
 */
export function createFilter(spec: string | undefined): NamespaceFilter {
  const tokens = (spec ?? '').split(/[\s,]+/).filter(Boolean);
  if (tokens.length === 0) return () => true;

  const include: RegExp[] = [];
  const exclude: RegExp[] = [];
  for (const token of tokens) {
    if (token.startsWith('-')) exclude.push(toRegExp(token.slice(1)));
    else include.push(toRegExp(token));
  }

  return (name) => {
    if (exclude.some((pattern) => pattern.test(name))) return false;
    return include.length === 0 || include.some((pattern) => pattern.test(name));
  };
}

function toRegExp(pattern: string): RegExp {
  // `X:*`의 `:*`는 "자신 또는 하위"를 뜻하므로 선택적 그룹으로 만든다.
  const childWildcard = pattern.endsWith(':*');
  const body = childWildcard ? pattern.slice(0, -2) : pattern;
  const source = body
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp(`^${source}${childWildcard ? '(?::.*)?' : ''}$`);
}
