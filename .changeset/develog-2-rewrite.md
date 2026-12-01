---
'develog': major
---

Rewrite develog for 2.0. Output methods bind console instead of wrapping it, so devtools shows your code as the call site. Logging is decided by a runtime switch (`?develog=` or `localStorage.develog`), then the new `enabled` option, then the hostname guess. Namespace filters use `debug`-style patterns (`API:*,-API:Noisy`), and a `level` threshold, per-namespace colors, and `trace`/`timeLog`/`assert` are new. `time`/`count` labels no longer change with the timestamp. `new Develog()` becomes `createLogger()`; see `docs/migration-2.0.md` for every renamed option.
