/** 로거가 쓰는 console 메서드 */
export type ConsoleLike = Pick<
  Console,
  | 'log'
  | 'info'
  | 'warn'
  | 'error'
  | 'debug'
  | 'trace'
  | 'group'
  | 'groupCollapsed'
  | 'groupEnd'
  | 'table'
  | 'time'
  | 'timeLog'
  | 'timeEnd'
  | 'count'
  | 'countReset'
  | 'assert'
>;

/**
 * 로거가 바깥 세계에서 읽는 모든 것. 부수효과가 있는 접근은 이 파일에만 둔다.
 * 테스트는 가짜 Runtime을 `createLoggerWith`에 넘긴다.
 */
export interface Runtime {
  readonly console: ConsoleLike;
  now(): Date;
  /** 브라우저면 `location.hostname`(빈 문자열일 수 있음), 브라우저 밖이면 `undefined` */
  readonly browserHostname: string | undefined;
  /** 런타임 스위치 값. 없거나 비어 있으면 `undefined` */
  readSwitch(key: string): string | undefined;
}

// @types/node 없이 Node의 process.env를 읽기 위한 최소 선언. 브라우저에서는 undefined다.
declare const process: { env?: Record<string, string | undefined> } | undefined;

export function defaultRuntime(): Runtime {
  const isBrowser = typeof document !== 'undefined' && typeof location !== 'undefined';
  return {
    console: globalThis.console,
    now: () => new Date(),
    browserHostname: isBrowser ? location.hostname : undefined,
    // 브라우저 밖에서 localStorage를 건드리면 Node 25+가 ExperimentalWarning을 출력한다.
    readSwitch: isBrowser ? (key) => readQuery(key) ?? readStorage(key) : readEnv,
  };
}

function readQuery(key: string): string | undefined {
  const params = new URLSearchParams(location.search);
  if (!params.has(key)) return undefined;
  // `?develog`처럼 값 없이 쓰면 전부 켠다.
  return params.get(key) || '*';
}

function readStorage(key: string): string | undefined {
  try {
    return globalThis.localStorage?.getItem(key) || undefined;
  } catch {
    // 샌드박스 iframe·일부 사생활 보호 모드에서는 접근만으로 예외가 난다.
    return undefined;
  }
}

function readEnv(key: string): string | undefined {
  if (typeof process === 'undefined') return undefined;
  const name = key.toUpperCase().replace(/[^A-Z0-9]/g, '_');
  return process.env?.[name] || undefined;
}
