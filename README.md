# develog

[![npm version](https://img.shields.io/npm/v/develog.svg)](https://www.npmjs.com/package/develog)
[![npm downloads](https://img.shields.io/npm/dt/develog.svg)](https://www.npmjs.com/package/develog)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A tiny browser logger for development. It keeps the devtools call site, filters by namespace and
level, stays silent in production, and can be switched on from the address bar when you need it.

- **Call sites preserved**: devtools links each line to your code, not to the logger.
- **Namespaces**: `[develog:API:User]` tags drawn as a colored badge per namespace, readable in light and dark devtools.
- **Filters**: `debug`-style patterns (`API:*,-API:Noisy`) and a level threshold.
- **Runtime switch**: `?develog=API:*` or `localStorage.develog` turns logging on in any build.
- **Zero dependencies**, ESM and CommonJS, full TypeScript types.

## Install

```sh
pnpm add develog
```

## Usage

```ts
import { createLogger } from 'develog';

export const logger = createLogger({ enabled: import.meta.env.DEV });

const api = logger.namespace('API');
api.info('GET /users', response); // [develog:API] GET /users {...}
api.namespace('Auth').warn('token expires soon'); // [develog:API:Auth] token expires soon
```

Need it on in a deployed build? Open the page with `?develog=API:*` or run
`localStorage.develog = 'API:*'` in the console and reload.

## Documentation

- [Introduction and live demo](https://junjuny0227.github.io/Develog/)
- [English](./docs/README.en.md)
- [한국어](./docs/README.ko.md)
- [Migrating from 1.x](./docs/migration-2.0.md)

## License

MIT. See [LICENSE](./LICENSE).
