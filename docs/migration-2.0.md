# Migrating to develog 2.0

2.0 is a redesign. The logger now binds console methods instead of wrapping them, so devtools shows
your code as the call site. Turning logging on is driven by an explicit `enabled` value or a runtime
switch, with the hostname guess kept only as the fallback. The reasons are in `docs/rfc-2.0.md`.

1. Update to `develog@^2.0.0`. Node.js 22.18 or newer is required when running in Node.
2. Replace `new Develog(options)` with `createLogger(options)` and rename options with the tables
   below.
3. Pass `enabled: import.meta.env.DEV` (or your bundler's equivalent) instead of relying on the
   hostname, unless the guess suits you.

## Exports

| 1.x                          | 2.0                                     |
| ---------------------------- | --------------------------------------- |
| `new Develog(options)`       | `createLogger(options)`                 |
| `develog`                    | `develog` (unchanged)                   |
| `detectEnvironment(custom?)` | `detectEnvironment(hostname?)`          |
| `formatTimestamp(format)`    | removed; pass a function to `timestamp` |
| `Develog` class type         | `Logger` interface                      |

## Options

| 1.x                                   | 2.0                                              |
| ------------------------------------- | ------------------------------------------------ |
| `enabledEnvironments: ['local']`      | `enabled: () => detectEnvironment() === 'local'` |
| `forceEnvironment: 'production'`      | `enabled: false` (or `true`)                     |
| `customHostnamePatterns: { dev: re }` | `enabled: () => re.test(location.hostname)`      |
| `enabledNamespaces: ['API', 'DB']`    | `filter: 'API,DB'`                               |
| `enabledNamespaces: ['API:*']`        | `filter: 'API:*'` (same meaning)                 |
| `prefix: '[app]'`                     | `prefix: 'app'` (brackets are added)             |
| `showTimestamp: true`                 | `timestamp: true`                                |
| `timestampFormat: 'time'`             | `timestamp: 'time'` (now `HH:MM:SS.mmm`)         |
| `timestampFormat: 'iso'`              | `timestamp: 'iso'`                               |
| `timestampFormat: 'datetime'`         | `timestamp: (d) => d.toLocaleString()`           |
| `timestampFormat: 'ms'`               | `timestamp: (d) => String(d.getTime())`          |

## Logger members

| 1.x                   | 2.0                                           |
| --------------------- | --------------------------------------------- |
| `getEnvironment()`    | `detectEnvironment()`                         |
| `isLoggingEnabled()`  | `enabled` (property)                          |
| `clear()`             | removed; call `console.clear()`               |
| `namespace(name)`     | unchanged                                     |
| other console methods | unchanged; `trace`, `timeLog`, `assert` added |

## Behavior changes

- **Output tag**: `[develog]:API` became `[develog:API]`.
- **Hostname guess**: `localhost.evil.com` is no longer `local`; private IPs (`192.168.*` and
  friends) and `*.local` now are. Outside a browser the guess is always off.
- **Runtime switch**: `?develog=` and `localStorage.develog` turn logging on even when `enabled` is
  `false`. Pass `runtimeSwitch: false` to opt out.
- **Labels**: `time`/`count` labels no longer include the timestamp, and a missing label is
  `default` per namespace instead of one counter shared by every logger.
- **Colors**: in browsers the tag is drawn as a colored badge per namespace. Pass `color: false` for plain text.
- **Packaging**: built with tsdown; `dist/index.js` (ESM) and `dist/index.cjs` (CommonJS) with
  source maps.
