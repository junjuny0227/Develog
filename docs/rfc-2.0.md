# RFC: develog 2.0

- 상태: 확정 (Accepted), 구현 완료 — 구현과 달라진 점은 7절
- 확정일: 2026-12-01 — 소유자가 "결과물에 집중, 전부 갈아엎어도 됨"으로 위임해 모든 결정을 추천안으로 확정했다
- 작성일: 2026-12-01
- 대상 버전: `develog@2.0.0`
- 결정 범위: breaking change 허용. 1.x 사용자를 위한 마이그레이션 가이드(`docs/migration-2.0.md`)를 함께 제공한다.

## 1. 배경

1.x는 hostname 정규식으로 환경을 추측하고, console 메서드를 함수로 감싸 prefix를 붙인다. 이 두 전제에서 다음 문제가 나왔다. 근거의 파일:줄은 1.1.0 기준이고, "실측"은 npm에 배포된 `develog@1.1.0`을 Node에서 실행한 결과다.

| #   | 문제                                                                                          | 근거                                                                             |
| --- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| P1  | `showTimestamp`를 켜면 `time`/`timeEnd` 라벨에 호출 시각이 들어가 서로 달라진다               | `src/logger.ts:236,244,293-296` (실측: `No such label '[develog] [13:27:30] t'`) |
| P2  | 같은 이유로 `count`가 호출마다 새 라벨이 되어 항상 1이다                                      | `src/logger.ts:253,265` (실측: 1초 간격 두 번 → `c: 1`, `c: 1`)                  |
| P3  | 라벨 없는 `count()`가 네임스페이스 prefix를 무시해 모든 네임스페이스가 카운터 하나를 공유한다 | `src/logger.ts:255,267` (실측: `A.count()` 1, `B.count()` 2)                     |
| P4  | local 패턴에 끝 앵커가 없어 `localhost.evil.com`이 local이다                                  | `src/environment.ts:7` (실측)                                                    |
| P5  | LAN IP(`192.168.0.10`)와 프리뷰 도메인은 `unknown`이라 로그가 꺼진다                          | `src/environment.ts:6-12`, `src/logger.ts:24` (실측)                             |
| P6  | 활성 여부가 생성 시점에 고정되고, 배포된 화면에서 로그를 켤 방법이 없다                       | `src/logger.ts:13,59`                                                            |
| P7  | 감싼 함수가 console을 호출하므로 devtools에 표시되는 호출 위치가 `logger.ts`다                | `src/logger.ts:282-288`                                                          |
| P8  | 레벨 필터가 없다. `warn` 이상만 보고 싶어도 방법이 없다                                       | `src/types.ts:14-69`                                                             |
| P9  | 테스트가 `window` 전역 stub에 의존한다. 시간·저장소·console을 주입할 수 없다                  | `src/__tests__/logger.test.ts:42-44`                                             |

번들 기준선 (1.1.0, 실측): ESM 3,670 B, gzip 1,303 B.

## 2. 목표와 비목표

**목표**

- devtools의 호출 위치를 보존한다.
- 활성 여부는 번들러가 아는 신호(`import.meta.env.DEV` 등)를 우선하고, hostname 추측은 fallback으로만 쓴다.
- 배포된 화면에서도 본인 브라우저에서만 로그를 켤 수 있는 런타임 스위치를 둔다.
- 네임스페이스 필터(포함·제외·와일드카드)와 레벨 필터를 둔다.
- 1.1.0보다 작은 번들.

**비목표** (2.x 이후 후보)

- 원격 전송·transport, 로그 저장, 서버 로깅, 플러그인.

## 3. 아키텍처

```text
src/
  index.ts        공개 export
  types.ts        공개 타입
  environment.ts  detectEnvironment(hostname) — 순수 함수
  filter.ts       필터 문자열 파서·매처 — 순수 함수
  format.ts       prefix·타임스탬프·색상 — 순수 함수
  runtime.ts      실제 console/clock/location/storage 접근 (부수효과는 여기만)
  logger.ts       createLoggerWith(runtime, options) — 결정과 바인딩
```

결정 로직은 `Runtime`(console, now, hostname, readSwitch, supportsColor)을 주입받는다. 테스트는 가짜 Runtime을 넘기고, 공개 `createLogger`만 진짜 Runtime을 쓴다.

## 4. 결정

| ID  | 결정                                                                                                                                                                                                        | 기각한 대안                                                                                             |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| D1  | 활성 여부 우선순위: ① 런타임 스위치 ② `enabled` 옵션 ③ hostname 휴리스틱(브라우저에서만, local/dev/stage면 on). 브라우저 밖에서 ③은 항상 off                                                                | hostname 단독(P4·P5 재발). 휴리스틱 제거(설정 없는 사용 불가). 브라우저 밖 `NODE_ENV` 사용(테스트 소음) |
| D2  | 출력 메서드는 getter가 `console.x.bind(console, ...prefix)`를 돌려준다. 래퍼 함수가 호출 경로에 끼지 않으므로 devtools가 사용자 코드 위치를 보여준다. getter가 매번 바인딩하므로 타임스탬프도 호출 시각이다 | 래퍼 함수(P7)                                                                                           |
| D3  | 런타임 스위치: URL `?develog=<filter>` > `localStorage.develog` > `process.env.DEVELOG`. 값이 있으면 활성 + 그 값을 필터로 쓴다. 키 이름은 `runtimeSwitch`로 바꾸거나 `false`로 끈다                        | 스위치 없음(P6). 전역 mutable API(`develog.enable()`) — 상태 공유가 늘어남                              |
| D4  | 라벨을 쓰는 메서드(`time*`, `count*`)는 타임스탬프·색상 없는 고정 키 `[prefix:ns] label`을 쓴다. 라벨 생략 시 `default`                                                                                     | 표시용 prefix 재사용(P1~P3)                                                                             |
| D5  | `level: 'debug' \| 'info' \| 'warn' \| 'error' \| 'silent'`, 기본 `debug`. `debug`·`trace`=debug, `warn`=warn, `error`·`assert`=error, 나머지=info                                                          | 레벨 없음(P8)                                                                                           |
| D6  | 필터 문법은 `debug` 패키지와 같다: 쉼표·공백 구분, `*` 와일드카드, `-` 제외(제외가 우선). `API:*`는 `API` 자신도 포함한다. 루트 로거는 필터 대상이 아니다                                                   | 배열 옵션(`enabledNamespaces`) — 런타임 스위치와 문법이 갈림                                            |
| D7  | 브라우저(`document` 존재)에서는 `%c`로 네임스페이스별 고정 색(이름 해시 → hue)을 입힌다. `color: false`로 끈다                                                                                              | 색 없음                                                                                                 |
| D8  | esm + cjs 듀얼 배포. tsdown의 publint·attw가 빌드 단계에서 정합성을 검사한다                                                                                                                                | ESM 전용 — 소유자의 다른 라이브러리(Waitkit)와 배포 형식이 갈림                                         |
| D9  | `clear()`, `customHostnamePatterns`, `forceEnvironment`, `enabledEnvironments`, `formatTimestamp` export 제거. 대체: `console.clear()`, `enabled` 옵션                                                      | 유지 — 공개 표면만 늘어남                                                                               |
| D10 | 툴체인은 Waitkit과 같다: pnpm 12, TypeScript 7, tsdown, oxlint + oxlint-tsgolint, oxfmt, Vitest 5, changesets, trusted publishing. 패키지가 하나라 Turborepo·catalog는 쓰지 않는다                          | ESLint/Prettier/tsup 유지                                                                               |

## 5. 공개 API

```ts
export function createLogger(options?: LoggerOptions): Logger;
export const develog: Logger;
export function detectEnvironment(hostname?: string): Environment;

export type Environment = 'local' | 'dev' | 'stage' | 'production' | 'unknown';
export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent';
export type TimestampFormat = 'time' | 'iso' | ((date: Date) => string);

export interface LoggerOptions {
  enabled?: boolean | (() => boolean);
  filter?: string;
  level?: LogLevel;
  prefix?: string; // 기본 'develog'
  timestamp?: boolean | TimestampFormat; // true = 'time' (HH:MM:SS.mmm)
  color?: boolean; // 기본: 브라우저면 true
  runtimeSwitch?: string | false; // 기본 'develog'
}

export interface Logger {
  readonly name: string; // 루트는 '', 자식은 'API:User'
  readonly enabled: boolean;
  namespace(name: string): Logger;
  readonly log / info / warn / error / debug / trace: (...data: unknown[]) => void;
  readonly group / groupCollapsed: (...label: unknown[]) => void;
  readonly groupEnd: () => void;
  table(data: unknown, columns?: readonly string[]): void;
  time / timeEnd / countReset / count(label?: string): void;
  timeLog(label?: string, ...data: unknown[]): void;
  assert(condition: unknown, ...data: unknown[]): void;
}
```

## 6. 실행 순서

0. 1.1.0 게이트 기준선 (lint/type-check/format/test/build 모두 통과, 테스트 94개)
1. 툴체인 교체 — 코어 개발과 함께 진행
2. 이 RFC
3. 코어를 TDD로: environment → filter → format → logger(바인딩, 레벨, 네임스페이스, 스위치)
4. `example/`을 Vite 페이지로 교체하고 브라우저에서 호출 위치 확인
5. README(ko/en), 마이그레이션 가이드, AGENTS.md
6. pack + 클린 설치 검증, changeset(major). npm 배포는 소유자 승인 후

## 7. 구현과 달라진 점

| 항목           | RFC                                                  | 구현                                                                                                               | 이유                                                                                                    |
| -------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| 번들 크기      | 1.1.0보다 작게                                       | ESM 4.36 kB, gzip 2.05 kB (1.1.0: 3.67 kB / 1.30 kB). 목표 미달                                                    | 필터 파서, 런타임 스위치, 사설 IP 판별, 색 배지 팔레트, 레벨이 추가됨. 목표는 측정 없이 세운 추정치였다 |
| 런타임 스위치  | URL > localStorage > `process.env` 한 줄로 이어 읽음 | 브라우저는 URL > localStorage, 브라우저 밖은 `process.env`만 읽음                                                  | Node 25+는 `localStorage` 접근만으로 ExperimentalWarning을 출력해 SSR 로그를 어지럽힌다                 |
| 호출 위치      | 출력 메서드 전부                                     | `log`·`info`·`warn`·`error`·`debug`·`trace`·`group*`. `table`·`time*`·`count*`·`assert`는 인자 순서 때문에 감싼다  | 라벨·조건 인자 앞에 prefix를 bind할 수 없다                                                             |
| 색             | 이름 해시 → hue로 글자색                             | 16색 팔레트 배지(흰 글씨). 모든 색이 흰 글씨와 4.99:1 이상                                                         | 글자색 `hsl(h 65% 45%)`은 어두운 배경에서 최저 1.49:1, 밝은 배경에서 최저 2.01:1이었다(계산)            |
| 플레이그라운드 | `example/`을 Vite 플레이그라운드로                   | `example/`을 없애고 GitHub Pages 소개 페이지 `site/`로 대체. `src/`를 직접 import하고 데모는 실제 로거 출력을 쓴다 | 패키지가 하나라 워크스페이스가 필요 없고, 데모와 소개를 한 곳에 두는 편이 유지보수가 쉽다               |

호출 위치는 Chrome CDP의 `Runtime.consoleAPICalled` 스택으로 실측했다. 1.1.0은 `dist/index.js:1`, 2.0은 페이지의 `main.ts`가 첫 프레임이다(Vite dev 클라이언트가 감싸는 `warn`·`error`는 두 번째 프레임). 배포 빌드에서는 소스맵으로 되짚어 같은 결과를 확인했다.
