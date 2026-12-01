/**
 * 실행 환경. hostname만으로 추측한 값이므로 `enabled` 옵션이 없을 때의 fallback으로만 쓴다.
 */
export type Environment = 'local' | 'dev' | 'stage' | 'production' | 'unknown';

/**
 * 출력 레벨 임계값. 이 레벨보다 낮은 메서드는 아무것도 출력하지 않는다.
 * - `debug`: `debug`, `trace`
 * - `info`: `log`, `info`, `table`, `group*`, `time*`, `count*`
 * - `warn`: `warn`
 * - `error`: `error`, `assert`
 * - `silent`: 전부 끔
 */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent';

/**
 * 타임스탬프 형식.
 * - `time`: 로컬 시각 `HH:MM:SS.mmm`
 * - `iso`: ISO 8601 (UTC)
 * - 함수: 직접 만든 문자열
 */
export type TimestampFormat = 'time' | 'iso' | ((date: Date) => string);

/** `createLogger` 옵션 */
export interface LoggerOptions {
  /**
   * 출력 여부. 번들러가 주는 값(`import.meta.env.DEV` 등)을 넘기는 것을 권장한다.
   * 생략하면 브라우저에서는 hostname이 local/dev/stage일 때 켜지고, 브라우저 밖에서는 꺼진다.
   * 런타임 스위치가 설정되어 있으면 이 값보다 스위치가 우선한다.
   */
  enabled?: boolean | (() => boolean);
  /**
   * 네임스페이스 필터. `debug` 패키지와 같은 문법이다: `'API:*,-API:Noisy'`.
   * 루트 로거에는 적용되지 않는다. 런타임 스위치 값이 있으면 그 값으로 대체된다.
   */
  filter?: string;
  /** 출력 레벨 임계값. @default 'debug' */
  level?: LogLevel;
  /** 태그에 쓸 이름. `[develog:API]`처럼 출력된다. @default 'develog' */
  prefix?: string;
  /** 타임스탬프. `true`는 `'time'`과 같다. @default false */
  timestamp?: boolean | TimestampFormat;
  /** `%c`로 태그를 네임스페이스별 색 배지로 그릴지 여부. @default 브라우저(document 존재)면 true */
  color?: boolean;
  /**
   * 런타임 스위치 키. URL `?<key>=` > `localStorage[<key>]`(브라우저), `process.env[<KEY>]`(그 외)를 읽고,
   * 값이 있으면 로거를 켜고 그 값을 필터로 쓴다. `false`면 스위치를 읽지 않는다.
   * @default 'develog'
   */
  runtimeSwitch?: string | false;
}

/** console 출력 메서드 시그니처 */
export type LogMethod = (...data: unknown[]) => void;

/** 로거 */
export interface Logger {
  /** 네임스페이스 전체 이름. 루트는 `''`, 자식은 `'API:User'` */
  readonly name: string;
  /** 이 로거가 무언가를 출력할 수 있는지 (활성 상태이고, 필터를 통과하고, 레벨이 silent가 아님) */
  readonly enabled: boolean;
  /** 하위 네임스페이스 로거. 같은 이름이면 같은 인스턴스를 돌려준다. */
  namespace(name: string): Logger;
  readonly log: LogMethod;
  readonly info: LogMethod;
  readonly warn: LogMethod;
  readonly error: LogMethod;
  readonly debug: LogMethod;
  readonly trace: LogMethod;
  readonly group: LogMethod;
  readonly groupCollapsed: LogMethod;
  readonly groupEnd: () => void;
  table(data: unknown, columns?: readonly string[]): void;
  time(label?: string): void;
  timeLog(label?: string, ...data: unknown[]): void;
  timeEnd(label?: string): void;
  count(label?: string): void;
  countReset(label?: string): void;
  assert(condition: unknown, ...data: unknown[]): void;
}
