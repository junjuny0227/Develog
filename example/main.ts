import { createLogger, detectEnvironment } from '../src/index';

// 실제 앱에서는 번들러가 주는 값을 넘긴다. 런타임 스위치(?develog=)가 있으면 그쪽이 우선한다.
const logger = createLogger({ enabled: import.meta.env.DEV, timestamp: true });
const api = logger.namespace('API');
const user = api.namespace('User');
const noisy = api.namespace('Noisy');
const store = logger.namespace('Store');

const actions: Record<string, () => void> = {
  'log / info': () => {
    logger.log('루트 로거');
    api.info('GET /users', { status: 200 });
  },
  'warn / error': () => {
    store.warn('캐시가 오래됐습니다');
    api.error('요청 실패', new Error('timeout'));
  },
  '중첩 네임스페이스': () => {
    user.debug('프로필 로드', { id: 1 });
    noisy.log('폴링 tick');
  },
  group: () => {
    api.group('POST /orders');
    api.log('body', { item: 'coffee', qty: 2 });
    api.log('headers', { 'content-type': 'application/json' });
    api.groupEnd();
  },
  table: () => {
    store.table([
      { id: 1, name: 'coffee' },
      { id: 2, name: 'tea' },
    ]);
  },
  'time (0.5초)': () => {
    api.time('fetch');
    setTimeout(() => api.timeEnd('fetch'), 500);
  },
  count: () => {
    user.count('render');
  },
  assert: () => {
    store.assert(false, '항상 실패하는 assert');
  },
};

const actionsRoot = document.querySelector<HTMLDivElement>('#actions');
for (const [label, run] of Object.entries(actions)) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', run);
  actionsRoot?.append(button);
}

const status: Record<string, string> = {
  'detectEnvironment()': detectEnvironment(),
  'import.meta.env.DEV': String(import.meta.env.DEV),
  'logger.enabled': String(logger.enabled),
  'API:User enabled': String(user.enabled),
  'API:Noisy enabled': String(noisy.enabled),
  'Store enabled': String(store.enabled),
  '?develog': new URLSearchParams(location.search).get('develog') ?? '(없음)',
  'localStorage.develog': localStorage.getItem('develog') ?? '(없음)',
};
const statusRoot = document.querySelector<HTMLDListElement>('#status');
for (const [key, value] of Object.entries(status)) {
  const term = document.createElement('dt');
  term.textContent = key;
  const detail = document.createElement('dd');
  detail.textContent = value;
  statusRoot?.append(term, detail);
}

const form = document.querySelector<HTMLFormElement>('#switch-form');
const input = document.querySelector<HTMLInputElement>('#switch-input');
if (input) input.value = localStorage.getItem('develog') ?? '';
form?.addEventListener('submit', (event) => {
  event.preventDefault();
  localStorage.setItem('develog', input?.value ?? '');
  location.reload();
});
document.querySelector('#switch-clear')?.addEventListener('click', () => {
  localStorage.removeItem('develog');
  location.reload();
});
