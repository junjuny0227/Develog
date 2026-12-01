# develog

개발할 때만 쓰는 작은 브라우저 로거입니다. devtools의 호출 위치를 그대로 보여주고, 네임스페이스와
레벨로 걸러내며, 프로덕션에서는 조용합니다. 필요하면 배포된 화면에서도 주소창으로 켤 수 있습니다.

## 설치

```sh
pnpm add develog
```

Node.js에서 쓰려면 22.18 이상이 필요합니다. 브라우저 번들에는 제약이 없습니다.

## 빠른 시작

```ts
import { createLogger } from 'develog';

// 번들러가 아는 값을 넘기는 것을 권장합니다 (Vite: import.meta.env.DEV)
export const logger = createLogger({ enabled: import.meta.env.DEV });

logger.log('앱 시작'); // [develog] 앱 시작

const api = logger.namespace('API');
api.info('GET /users', response); // [develog:API] GET /users {...}
api.namespace('Auth').warn('토큰 만료 임박'); // [develog:API:Auth] 토큰 만료 임박
```

설정 없이 바로 쓰고 싶으면 기본 인스턴스 `develog`를 가져오면 됩니다. 이 경우 활성 여부는
hostname으로 추측합니다([활성 여부](#활성-여부) 참고).

```ts
import { develog } from 'develog';

develog.log('hello');
```

## 호출 위치

1.x는 console 호출을 함수로 감쌌기 때문에 devtools 오른쪽의 위치가 항상 라이브러리 파일이었습니다.
2.0의 출력 메서드는 `console.log.bind(console, prefix)`를 돌려주므로 위치가 내 코드를 가리킵니다.

호출 위치가 보존되는 메서드: `log`, `info`, `warn`, `error`, `debug`, `trace`, `group`,
`groupCollapsed`, `groupEnd`.

`table`, `time`, `timeLog`, `timeEnd`, `count`, `countReset`, `assert`는 인자 순서 때문에 bind할
수 없어 함수로 감쌉니다. 이 메서드들의 위치는 라이브러리 파일로 표시됩니다.

## 활성 여부

로거를 만들 때 한 번 결정합니다. 우선순위는 다음과 같습니다.

1. **런타임 스위치**: 값이 있으면 켜고, 그 값을 필터로 씁니다.
2. **`enabled` 옵션**: `boolean` 또는 `() => boolean`
3. **hostname 추측**: 브라우저에서 hostname이 `local`/`dev`/`stage`면 켭니다. 브라우저 밖에서는
   끕니다(테스트 출력을 어지럽히지 않도록).

| 환경       | hostname 예                                                                                                         |
| ---------- | ------------------------------------------------------------------------------------------------------------------- |
| local      | `localhost`, `*.localhost`, `*.local`, `127.x.x.x`, `::1`, 사설 IP(`10.*`, `172.16-31.*`, `192.168.*`), `169.254.*` |
| dev        | `dev.example.com`, `api.development.example.io`                                                                     |
| stage      | `stage.example.com`, `app.staging.example.io`                                                                       |
| production | `www.example.com`, `prod.example.com`                                                                               |
| unknown    | 그 외 (`example.com`, `myapp.dev`, `*.vercel.app` 등)                                                               |

`detectEnvironment(hostname?)`로 직접 판별할 수도 있습니다.

## 런타임 스위치

배포된 화면에서 내 브라우저에만 로그를 켜는 방법입니다. 다른 사용자에게는 영향이 없습니다.

```text
https://example.com/?develog=API:*        # 이 페이지 로드에서만
https://example.com/?develog              # 값 없이 쓰면 전부(*)
```

```js
localStorage.develog = 'API:*,-API:Noisy'; // 새로고침 후 계속 유지
localStorage.removeItem('develog'); // 끄기
```

브라우저에서는 URL 쿼리가 localStorage보다 우선합니다. 브라우저 밖(SSR, 테스트)에서는 환경 변수
`DEVELOG`를 읽습니다. 키 이름은 `runtimeSwitch` 옵션으로 바꾸거나(`'myapp:log'` → 환경 변수
`MYAPP_LOG`), `false`로 스위치 자체를 끌 수 있습니다.

## 필터

`debug` 패키지와 같은 문법입니다.

| 패턴              | 의미                                        |
| ----------------- | ------------------------------------------- |
| `API`             | `API`만                                     |
| `API:*`           | `API`와 그 아래 전부 (`API:User:Auth` 포함) |
| `*:Auth`          | 마지막이 `Auth`인 모든 네임스페이스         |
| `API:*,-API:Poll` | `API` 아래 전부, 단 `API:Poll` 제외         |
| `-DB:*`           | `DB`와 그 아래를 뺀 전부                    |

쉼표나 공백으로 구분하고, `-`로 시작하는 제외 패턴이 포함보다 우선합니다. 루트 로거는 필터 대상이
아닙니다.

```ts
const logger = createLogger({ enabled: true, filter: 'API:*,-API:Poll' });
```

## 레벨

```ts
const logger = createLogger({ enabled: true, level: 'warn' }); // warn, error, assert만
```

| level    | 출력되는 메서드            |
| -------- | -------------------------- |
| `debug`  | 전부 (기본값)              |
| `info`   | `debug`, `trace`를 뺀 전부 |
| `warn`   | `warn`, `error`, `assert`  |
| `error`  | `error`, `assert`          |
| `silent` | 없음                       |

## 타임스탬프와 색

```ts
createLogger({ enabled: true, timestamp: true }); // [develog] 09:05:07.042 ...
createLogger({ enabled: true, timestamp: 'iso' }); // [develog] 2026-12-01T00:05:07.042Z ...
createLogger({ enabled: true, timestamp: (d) => d.toLocaleTimeString() });
```

브라우저에서는 태그를 배지로 그립니다. 네임스페이스 이름으로 정해지는 배경색 위에 흰 글씨를 얹고, 모든 배경색이 흰 글씨와 4.5:1 이상 대비를 가지므로 밝은·어두운 devtools 테마 어디서나 읽힙니다. `color: false`로 끕니다.

`time`/`count` 계열의 라벨에는 타임스탬프가 들어가지 않으므로 `time('x')`와 `timeEnd('x')`가 항상
짝이 맞습니다. 라벨을 생략하면 네임스페이스별 `default` 라벨을 씁니다.

## API

### `createLogger(options?)`

| 옵션            | 타입                                                 | 기본값            |
| --------------- | ---------------------------------------------------- | ----------------- |
| `enabled`       | `boolean \| () => boolean`                           | hostname 추측     |
| `filter`        | `string`                                             | 전부 통과         |
| `level`         | `'debug' \| 'info' \| 'warn' \| 'error' \| 'silent'` | `'debug'`         |
| `prefix`        | `string`                                             | `'develog'`       |
| `timestamp`     | `boolean \| 'time' \| 'iso' \| (date) => string`     | `false`           |
| `color`         | `boolean`                                            | 브라우저면 `true` |
| `runtimeSwitch` | `string \| false`                                    | `'develog'`       |

### `Logger`

| 멤버                                            | 설명                                   |
| ----------------------------------------------- | -------------------------------------- |
| `name`                                          | 네임스페이스 전체 이름 (루트는 `''`)   |
| `enabled`                                       | 이 로거가 무언가를 출력할 수 있는지    |
| `namespace(name)`                               | 하위 로거. 같은 이름이면 같은 인스턴스 |
| `log` `info` `warn` `error` `debug` `trace`     | console과 같음                         |
| `group` `groupCollapsed` `groupEnd`             | console과 같음                         |
| `table(data, columns?)`                         | 태그 한 줄 뒤에 표                     |
| `time` `timeLog` `timeEnd` `count` `countReset` | 라벨은 `[develog:NS] label`            |
| `assert(condition, ...data)`                    | console과 같음                         |

### `detectEnvironment(hostname?)`

`'local' | 'dev' | 'stage' | 'production' | 'unknown'`을 돌려줍니다. 인자를 생략하면
`location.hostname`을 씁니다.

## 자주 묻는 질문

**프로덕션 번들에서 완전히 빠지나요?** 쓰지 않으면 tree-shaking으로 빠집니다. 쓰는 경우에는 런타임
스위치를 위해 코드가 남고, 꺼진 메서드는 아무 일도 하지 않는 함수입니다. 단 인자 식은 평가되므로
무거운 계산은 `if (logger.enabled)`로 감싸세요.

**SSR에서 써도 되나요?** 됩니다. 브라우저 밖에서는 기본으로 꺼지고, `enabled: true`나 `DEVELOG`
환경 변수로 켭니다.

**구조 분해해도 되나요?** `const { log } = logger`도 동작하지만, 꺼내는 시점의 타임스탬프가 고정됩니다.

## 라이선스

MIT
