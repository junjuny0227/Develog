import type { ConsoleLike } from '../../src/runtime';

// An in-page stand-in for the devtools console. develog writes to it through the same runtime
// interface it uses for the real console, so the panel shows the library's actual output.

type Kind = 'log' | 'info' | 'debug' | 'warn' | 'error' | 'group';

export class ConsolePanel {
  readonly console: ConsoleLike;
  readonly #root: HTMLElement;
  readonly #timers = new Map<string, number>();
  readonly #counts = new Map<string, number>();
  #depth = 0;

  constructor(root: HTMLElement) {
    this.#root = root;
    const line =
      (kind: Kind) =>
      (...data: unknown[]): void =>
        this.#append(kind, data);
    this.console = {
      log: line('log'),
      info: line('info'),
      debug: line('debug'),
      trace: line('debug'),
      warn: line('warn'),
      error: line('error'),
      group: (...data: unknown[]) => {
        this.#append('group', data);
        this.#depth += 1;
      },
      groupCollapsed: (...data: unknown[]) => {
        this.#append('group', data);
        this.#depth += 1;
      },
      groupEnd: () => {
        this.#depth = Math.max(0, this.#depth - 1);
      },
      table: (data: unknown) => this.#append('log', [data]),
      time: (label = 'default') => {
        this.#timers.set(label, performance.now());
      },
      timeLog: (label = 'default', ...data: unknown[]) => this.#elapsed(label, data),
      timeEnd: (label = 'default') => {
        this.#elapsed(label, []);
        this.#timers.delete(label);
      },
      count: (label = 'default') => {
        const next = (this.#counts.get(label) ?? 0) + 1;
        this.#counts.set(label, next);
        this.#append('log', [`${label}: ${next}`]);
      },
      countReset: (label = 'default') => {
        this.#counts.delete(label);
      },
      assert: (condition?: boolean, ...data: unknown[]) => {
        if (!condition) this.#append('error', ['Assertion failed:', ...data]);
      },
    };
  }

  clear(): void {
    this.#root.replaceChildren();
    this.#timers.clear();
    this.#counts.clear();
    this.#depth = 0;
  }

  #elapsed(label: string, data: unknown[]): void {
    const started = this.#timers.get(label);
    if (started === undefined) return;
    this.#append('log', [`${label}: ${(performance.now() - started).toFixed(0)} ms`, ...data]);
  }

  #append(kind: Kind, data: unknown[]): void {
    const row = document.createElement('div');
    row.className = `line line-${kind}`;
    row.style.setProperty('--depth', String(this.#depth));
    row.append(...renderArgs(data));
    this.#root.append(row);
    this.#root.scrollTop = this.#root.scrollHeight;
  }
}

// Supports the one format directive develog emits (%c); everything else is shown as a value.
function renderArgs(data: unknown[]): Node[] {
  const [first, ...rest] = data;
  const nodes: Node[] = [];
  if (typeof first === 'string' && first.includes('%c')) {
    const [lead = '', ...styled] = first.split('%c');
    if (lead) nodes.push(document.createTextNode(lead));
    for (const segment of styled) {
      const span = document.createElement('span');
      const style = rest.shift();
      if (typeof style === 'string') span.style.cssText = style;
      span.textContent = segment;
      nodes.push(span);
    }
  } else if (first !== undefined) {
    rest.unshift(first);
  }
  for (const value of rest) {
    nodes.push(document.createTextNode(' '), renderValue(value));
  }
  return nodes;
}

function renderValue(value: unknown): Node {
  const span = document.createElement('span');
  if (typeof value === 'string') {
    span.textContent = value;
    return span;
  }
  span.className = typeof value === 'object' && value !== null ? 'val-object' : 'val-primitive';
  span.textContent =
    value instanceof Error ? `${value.name}: ${value.message}` : JSON.stringify(value);
  return span;
}
