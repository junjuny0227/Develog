import { detectEnvironment } from './environment';
import { createFilter } from './filter';
import { formatTimestamp, namespaceColor, prefixArgs, tagOf } from './format';
import type { Runtime } from './runtime';
import type { LogLevel, LogMethod, Logger, LoggerOptions, TimestampFormat } from './types';

type OutputLevel = Exclude<LogLevel, 'silent'>;
type BoundMethod =
  | 'log'
  | 'info'
  | 'warn'
  | 'error'
  | 'debug'
  | 'trace'
  | 'group'
  | 'groupCollapsed';
type LabelMethod = 'time' | 'timeLog' | 'timeEnd' | 'count' | 'countReset';

const LEVEL_RANK: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3, silent: 4 };
const ENABLED_ENVIRONMENTS = new Set(['local', 'dev', 'stage']);
const noop = (): void => {};

/** 루트와 모든 자식이 공유하는, 생성 시 한 번 결정되는 설정 */
interface Settings {
  readonly runtime: Runtime;
  readonly active: boolean;
  readonly matches: (name: string) => boolean;
  readonly minRank: number;
  readonly prefix: string;
  readonly timestamp: TimestampFormat | undefined;
  readonly color: boolean;
}

/**
 * Runtime을 주입받아 로거를 만든다. 공개 API는 `createLogger`이고, 이 함수는 테스트용 진입점이다.
 */
export function createLoggerWith(runtime: Runtime, options: LoggerOptions = {}): Logger {
  const isBrowser = runtime.browserHostname !== undefined;
  const switchKey = options.runtimeSwitch ?? 'develog';
  const switchValue = switchKey === false ? undefined : runtime.readSwitch(switchKey);
  const timestamp = options.timestamp === true ? 'time' : options.timestamp || undefined;

  return new DevelogLogger(
    {
      runtime,
      active: switchValue !== undefined || resolveEnabled(options.enabled, runtime.browserHostname),
      matches: createFilter(switchValue ?? options.filter),
      minRank: LEVEL_RANK[options.level ?? 'debug'],
      prefix: options.prefix ?? 'develog',
      timestamp,
      color: options.color ?? isBrowser,
    },
    '',
  );
}

function resolveEnabled(
  enabled: LoggerOptions['enabled'],
  browserHostname: string | undefined,
): boolean {
  if (typeof enabled === 'function') return enabled();
  if (enabled !== undefined) return enabled;
  // 브라우저 밖에서 hostname 추측은 의미가 없고, 사용자 테스트 출력만 어지럽힌다.
  if (browserHostname === undefined) return false;
  return ENABLED_ENVIRONMENTS.has(detectEnvironment(browserHostname));
}

class DevelogLogger implements Logger {
  readonly name: string;
  readonly enabled: boolean;
  readonly #settings: Settings;
  readonly #console: Runtime['console'];
  readonly #tag: string;
  readonly #color: string | undefined;
  readonly #children = new Map<string, DevelogLogger>();

  constructor(settings: Settings, name: string) {
    this.#settings = settings;
    this.#console = settings.runtime.console;
    this.name = name;
    this.#tag = tagOf(settings.prefix, name);
    this.#color = settings.color ? namespaceColor(name || settings.prefix) : undefined;
    this.enabled =
      settings.active &&
      settings.minRank < LEVEL_RANK.silent &&
      (name === '' || settings.matches(name));
  }

  namespace(name: string): Logger {
    let child = this.#children.get(name);
    if (!child) {
      child = new DevelogLogger(this.#settings, this.name ? `${this.name}:${name}` : name);
      this.#children.set(name, child);
    }
    return child;
  }

  // 출력 메서드는 getter가 console 메서드에 prefix를 bind해서 돌려준다.
  // 호출 스택에 라이브러리 함수가 끼지 않으므로 devtools가 사용자 코드의 위치를 보여준다.
  get log(): LogMethod {
    return this.#bind('log', 'info');
  }
  get info(): LogMethod {
    return this.#bind('info', 'info');
  }
  get warn(): LogMethod {
    return this.#bind('warn', 'warn');
  }
  get error(): LogMethod {
    return this.#bind('error', 'error');
  }
  get debug(): LogMethod {
    return this.#bind('debug', 'debug');
  }
  get trace(): LogMethod {
    return this.#bind('trace', 'debug');
  }
  get group(): LogMethod {
    return this.#bind('group', 'info');
  }
  get groupCollapsed(): LogMethod {
    return this.#bind('groupCollapsed', 'info');
  }
  get groupEnd(): () => void {
    return this.#allows('info') ? this.#console.groupEnd.bind(this.#console) : noop;
  }

  // 아래 메서드는 인자 위치 때문에 bind할 수 없어 함수로 감싼다. 구조 분해해도 동작하도록 화살표 함수다.
  readonly table = (data: unknown, columns?: readonly string[]): void => {
    if (!this.#allows('info')) return;
    this.#console.log(...this.#prefix());
    if (columns) this.#console.table(data, [...columns]);
    else this.#console.table(data);
  };
  readonly time = (label?: string): void => this.#labelled('time', label);
  readonly timeEnd = (label?: string): void => this.#labelled('timeEnd', label);
  readonly count = (label?: string): void => this.#labelled('count', label);
  readonly countReset = (label?: string): void => this.#labelled('countReset', label);
  readonly timeLog = (label?: string, ...data: unknown[]): void =>
    this.#labelled('timeLog', label, data);
  readonly assert = (condition: unknown, ...data: unknown[]): void => {
    if (this.#allows('error')) this.#console.assert(Boolean(condition), ...this.#prefix(), ...data);
  };

  #allows(level: OutputLevel): boolean {
    return this.enabled && LEVEL_RANK[level] >= this.#settings.minRank;
  }

  #bind(method: BoundMethod, level: OutputLevel): LogMethod {
    return this.#allows(level)
      ? this.#console[method].bind(this.#console, ...this.#prefix())
      : noop;
  }

  // 라벨 메서드는 시작과 끝의 키가 같아야 하므로 타임스탬프·색 없는 고정 키를 쓴다.
  #labelled(method: LabelMethod, label = 'default', data: unknown[] = []): void {
    if (this.#allows('info')) this.#console[method](`${this.#tag} ${label}`, ...data);
  }

  #prefix(): string[] {
    const { timestamp, runtime } = this.#settings;
    const stamp = timestamp ? formatTimestamp(runtime.now(), timestamp) : undefined;
    return prefixArgs(this.#tag, stamp, this.#color);
  }
}
