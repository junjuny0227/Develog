# develog

A tiny browser logger for development. It keeps the devtools call site, filters by namespace and
level, stays silent in production, and can be switched on from the address bar of a deployed page.

## Install

```sh
pnpm add develog
```

Node.js 22.18 or newer is required when running in Node. Browser bundles have no requirement.

## Quick start

```ts
import { createLogger } from 'develog';

// Pass a value your bundler knows (Vite: import.meta.env.DEV).
export const logger = createLogger({ enabled: import.meta.env.DEV });

logger.log('app started'); // [develog] app started

const api = logger.namespace('API');
api.info('GET /users', response); // [develog:API] GET /users {...}
api.namespace('Auth').warn('token expires soon'); // [develog:API:Auth] token expires soon
```

For zero setup, import the default instance `develog`. It guesses from the hostname whether to log
(see [When it logs](#when-it-logs)).

```ts
import { develog } from 'develog';

develog.log('hello');
```

## Call sites

1.x wrapped every console call in a function, so the location on the right of the devtools console
always pointed into the library. In 2.0 the output methods return
`console.log.bind(console, prefix)`, so the location points at your code.

Call sites are kept for `log`, `info`, `warn`, `error`, `debug`, `trace`, `group`,
`groupCollapsed`, and `groupEnd`.

`table`, `time`, `timeLog`, `timeEnd`, `count`, `countReset`, and `assert` cannot be bound because
of their argument order, so they are wrapped and show the library as their location.

## When it logs

Decided once, when the logger is created, in this order:

1. **Runtime switch**: when set, logging is on and its value becomes the filter.
2. **`enabled` option**: `boolean` or `() => boolean`.
3. **Hostname guess**: in a browser, on when the hostname is `local`, `dev`, or `stage`. Outside a
   browser it is off, so it never floods your test output.

| Environment | Hostnames                                                                                                                |
| ----------- | ------------------------------------------------------------------------------------------------------------------------ |
| local       | `localhost`, `*.localhost`, `*.local`, `127.x.x.x`, `::1`, private IPs (`10.*`, `172.16-31.*`, `192.168.*`), `169.254.*` |
| dev         | `dev.example.com`, `api.development.example.io`                                                                          |
| stage       | `stage.example.com`, `app.staging.example.io`                                                                            |
| production  | `www.example.com`, `prod.example.com`                                                                                    |
| unknown     | anything else (`example.com`, `myapp.dev`, `*.vercel.app`, ...)                                                          |

`detectEnvironment(hostname?)` exposes the same guess.

## Runtime switch

Turns logging on in your own browser on a deployed page. Nobody else is affected.

```text
https://example.com/?develog=API:*        # this page load only
https://example.com/?develog              # no value means everything (*)
```

```js
localStorage.develog = 'API:*,-API:Noisy'; // persists across reloads
localStorage.removeItem('develog'); // off again
```

In a browser the URL query wins over localStorage. Outside a browser (SSR, tests) the `DEVELOG`
environment variable is read. Rename the key with the `runtimeSwitch` option (`'myapp:log'` reads
the `MYAPP_LOG` variable), or pass `false` to ignore switches entirely.

## Filters

Same syntax as the `debug` package.

| Pattern           | Matches                                         |
| ----------------- | ----------------------------------------------- |
| `API`             | `API` only                                      |
| `API:*`           | `API` and everything below it (`API:User:Auth`) |
| `*:Auth`          | every namespace ending in `Auth`                |
| `API:*,-API:Poll` | everything under `API` except `API:Poll`        |
| `-DB:*`           | everything except `DB` and below                |

Separate patterns with commas or spaces. Exclusions (`-`) win over inclusions. The root logger is
never filtered.

```ts
const logger = createLogger({ enabled: true, filter: 'API:*,-API:Poll' });
```

## Levels

```ts
const logger = createLogger({ enabled: true, level: 'warn' }); // warn, error, assert only
```

| level    | Methods that print             |
| -------- | ------------------------------ |
| `debug`  | all (default)                  |
| `info`   | all except `debug` and `trace` |
| `warn`   | `warn`, `error`, `assert`      |
| `error`  | `error`, `assert`              |
| `silent` | none                           |

## Timestamps and colors

```ts
createLogger({ enabled: true, timestamp: true }); // [develog] 09:05:07.042 ...
createLogger({ enabled: true, timestamp: 'iso' }); // [develog] 2026-12-01T00:05:07.042Z ...
createLogger({ enabled: true, timestamp: (d) => d.toLocaleTimeString() });
```

In a browser the tag is drawn as a badge: white text on a color picked from the namespace name.
Every badge color keeps at least 4.5:1 contrast with its white text, so tags stay readable in light
and dark devtools themes. Turn it off with `color: false`.

Labels of the `time` and `count` families never include a timestamp, so `time('x')` and
`timeEnd('x')` always pair up. Without a label they use a per-namespace `default` label.

## API

### `createLogger(options?)`

| Option          | Type                                                 | Default             |
| --------------- | ---------------------------------------------------- | ------------------- |
| `enabled`       | `boolean \| () => boolean`                           | hostname guess      |
| `filter`        | `string`                                             | everything          |
| `level`         | `'debug' \| 'info' \| 'warn' \| 'error' \| 'silent'` | `'debug'`           |
| `prefix`        | `string`                                             | `'develog'`         |
| `timestamp`     | `boolean \| 'time' \| 'iso' \| (date) => string`     | `false`             |
| `color`         | `boolean`                                            | `true` in a browser |
| `runtimeSwitch` | `string \| false`                                    | `'develog'`         |

### `Logger`

| Member                                          | Description                            |
| ----------------------------------------------- | -------------------------------------- |
| `name`                                          | full namespace (`''` for the root)     |
| `enabled`                                       | whether this logger can print anything |
| `namespace(name)`                               | child logger; same name, same instance |
| `log` `info` `warn` `error` `debug` `trace`     | as in console                          |
| `group` `groupCollapsed` `groupEnd`             | as in console                          |
| `table(data, columns?)`                         | one tag line, then the table           |
| `time` `timeLog` `timeEnd` `count` `countReset` | labels are `[develog:NS] label`        |
| `assert(condition, ...data)`                    | as in console                          |

### `detectEnvironment(hostname?)`

Returns `'local' | 'dev' | 'stage' | 'production' | 'unknown'`. Without an argument it reads
`location.hostname`.

## FAQ

**Is it removed from production bundles?** If you never import it, tree-shaking drops it. If you do,
the code stays so the runtime switch can work, and disabled methods are no-op functions. Arguments
are still evaluated, so guard expensive ones with `if (logger.enabled)`.

**Can I use it during SSR?** Yes. Outside a browser it is off by default; turn it on with
`enabled: true` or the `DEVELOG` environment variable.

**Can I destructure methods?** `const { log } = logger` works, but the timestamp is fixed at the
moment you take the method out.

## License

MIT
