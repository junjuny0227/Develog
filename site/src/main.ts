import { createLogger, type Logger, type LoggerOptions, type LogLevel } from '../../src/index';
import { createLoggerWith } from '../../src/logger';
import { ConsolePanel } from './console-panel';
import { enableSnippets, filterExamples, setupSnippet } from './content';
import { renderCode } from './highlight';

import './styles.css';

function byId<T extends HTMLElement>(id: string, type: { new (): T; prototype: T }): T {
  const found = document.getElementById(id);
  if (!(found instanceof type)) throw new Error(`Missing #${id}`);
  return found;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// --- Live demo ------------------------------------------------------------------------------

const NAMESPACES = ['API', 'API:Auth', 'API:Poll', 'Store', 'UI'] as const;
const LEVELS: readonly LogLevel[] = ['debug', 'info', 'warn', 'error', 'silent'];

const panel = new ConsolePanel(byId('console-lines', HTMLDivElement));
const filterInput = byId('filter', HTMLInputElement);
const levelSelect = byId('level', HTMLSelectElement);
const timestampToggle = byId('timestamp', HTMLInputElement);
const chips = byId('chips', HTMLUListElement);
const runButton = byId('run', HTMLButtonElement);

// The page reads the runtime switch into the filter box, so `?develog=Store` shows how it works.
function initialFilter(): string {
  const query = new URLSearchParams(location.search);
  if (query.has('develog')) return query.get('develog') || '*';
  try {
    return localStorage.getItem('develog') ?? '-API:Poll';
  } catch {
    return '-API:Poll';
  }
}

filterInput.value = initialFilter();
for (const level of LEVELS) levelSelect.add(new Option(level, level));

let loggers: Logger[] = [];

// Two loggers with the same options: one draws into the panel, one prints to the real console.
function rebuild(): void {
  const options: LoggerOptions = {
    enabled: true,
    filter: filterInput.value,
    level: LEVELS.find((level) => level === levelSelect.value) ?? 'debug',
    timestamp: timestampToggle.checked,
    runtimeSwitch: false,
  };
  const panelLogger = createLoggerWith(
    {
      console: panel.console,
      now: () => new Date(),
      browserHostname: location.hostname,
      readSwitch: () => undefined,
    },
    { ...options, color: true },
  );
  loggers = [panelLogger, createLogger(options)];

  chips.replaceChildren(
    ...NAMESPACES.map((name) => {
      const chip = document.createElement('li');
      const on = panelLogger.namespace(name).enabled;
      chip.className = on ? 'chip on' : 'chip';
      chip.textContent = name;
      chip.title = on ? `${name} prints` : `${name} is filtered out`;
      return chip;
    }),
  );
}

// Each run gets a number; changing a control starts a new run and the old one stops at its
// next pause, so the panel never mixes output from two option sets.
let generation = 0;

async function runApp(): Promise<void> {
  const id = (generation += 1);
  const active = loggers;
  const alive = () => id === generation;
  // Each step runs once per logger. In devtools, the location column points at these lines.
  const emit = (step: (logger: Logger) => void): void => {
    for (const logger of active) step(logger);
  };

  panel.clear();
  emit((log) => log.info('app started', { version: '2.0.0' }));
  await sleep(160);
  if (!alive()) return;
  emit((log) => log.namespace('API').info('GET /users', { status: 200, ms: 182 }));
  emit((log) =>
    log.namespace('API').namespace('Auth').debug('token refreshed', { expiresIn: 3600 }),
  );
  emit((log) => log.namespace('API').namespace('Poll').log('tick', 1));
  await sleep(160);
  if (!alive()) return;
  emit((log) => log.namespace('Store').group('cart/add'));
  emit((log) => log.namespace('Store').log('item', { id: 7, name: 'coffee' }));
  emit((log) => log.namespace('Store').log('total', 12.5));
  emit((log) => log.namespace('Store').groupEnd());
  emit((log) => log.namespace('API').namespace('Poll').log('tick', 2));
  await sleep(160);
  if (!alive()) return;
  emit((log) => log.namespace('UI').warn('image has no alt text', 'hero.png'));
  emit((log) => log.namespace('API').time('GET /orders'));
  await sleep(320);
  // End the timer even when superseded, so the real console has no timer left open.
  emit((log) => log.namespace('API').timeEnd('GET /orders'));
  if (!alive()) return;
  emit((log) => log.namespace('API').error('POST /checkout failed', { status: 503 }));
  emit((log) => log.namespace('UI').count('render'));
  emit((log) => log.namespace('UI').count('render'));
  emit((log) => log.namespace('API').namespace('Poll').log('tick', 3));
}

function restart(): void {
  rebuild();
  void runApp();
}

filterInput.addEventListener('change', restart);
levelSelect.addEventListener('change', restart);
timestampToggle.addEventListener('change', restart);
byId('demo-form', HTMLFormElement).addEventListener('submit', (event) => {
  event.preventDefault();
  restart();
});
runButton.addEventListener('click', () => void runApp());
byId('clear', HTMLButtonElement).addEventListener('click', () => panel.clear());

restart();

// --- Code samples ---------------------------------------------------------------------------

renderCode(byId('setup-code', HTMLPreElement), setupSnippet);

const enableCode = byId('enable-code', HTMLPreElement);
const tabs = [...document.querySelectorAll<HTMLButtonElement>('[data-tab]')];

function selectTab(name: string): void {
  for (const tab of tabs) {
    const selected = tab.dataset.tab === name;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
  }
  renderCode(enableCode, enableSnippets[name] ?? '');
}

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener('click', () => selectTab(tab.dataset.tab ?? 'vite'));
  tab.addEventListener('keydown', (event) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (step === 0) return;
    const next = tabs[(index + step + tabs.length) % tabs.length];
    next?.focus();
    selectTab(next?.dataset.tab ?? 'vite');
  });
}
selectTab('vite');

// --- Filter table and copy button -----------------------------------------------------------

const filterRows = byId('filter-rows', HTMLTableSectionElement);
for (const { pattern, meaning } of filterExamples) {
  const row = filterRows.insertRow();
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pattern';
  button.textContent = pattern;
  button.addEventListener('click', () => {
    filterInput.value = pattern;
    restart();
    document.getElementById('demo')?.scrollIntoView({ block: 'start' });
  });
  row.insertCell().append(button);
  row.insertCell().textContent = meaning;
}

async function copyFrom(button: HTMLButtonElement): Promise<void> {
  const source = document.getElementById(button.dataset.copy ?? '');
  if (source === null) return;
  try {
    await navigator.clipboard.writeText(source.textContent ?? '');
    button.textContent = 'Copied';
  } catch {
    button.textContent = 'Copy failed';
  }
  setTimeout(() => {
    button.textContent = 'Copy';
  }, 1500);
}

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-copy]')) {
  button.addEventListener('click', () => void copyFrom(button));
}
