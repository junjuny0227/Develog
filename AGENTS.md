# AGENTS.md

Instructions for coding agents working in this repository. Claude Code reads this file through
`CLAUDE.md`; Codex, Hermes, and other agents read it directly.

<!-- omh:agent-instructions:begin -->

## What this repo is

develog is a single-package library: a development-only browser logger published to npm as
`develog`. Source in `src/`, tests in `tests/`, and the introduction page in `site/` (a Vite page
deployed to https://junjuny0227.github.io/Develog/ that runs the real logger). The 2.0 design
and the reasons behind it are in `docs/rfc-2.0.md`; user-facing changes from 1.x are in
`docs/migration-2.0.md`; the release flow is in `docs/releasing.md`.

## Build and test

Requires Node.js 22.18+. pnpm is pinned by `packageManager` in `package.json` (corepack or pnpm's
own version switching picks it up).

| Command                                     | What it does                                                       | Status                                    |
| ------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------- |
| `pnpm install`                              | Install; CI uses `--frozen-lockfile`                               | verified (exit 0, 2026-12-01)             |
| `pnpm check`                                | format:check → build → lint → check-types → test, stops on failure | verified (exit 0, 2026-12-01)             |
| `pnpm format` / `pnpm format:check`         | oxfmt write / check (also formats Markdown, JSON, YAML, HTML)      | verified (exit 0, 2026-12-01)             |
| `pnpm lint` / `pnpm lint:fix`               | oxlint with type-aware rules (oxlint-tsgolint), warnings fail      | verified (exit 0, 2026-12-01)             |
| `pnpm check-types`                          | `tsc` (TypeScript 7) over `src`, `tests`, `site/src`, configs      | verified (exit 0, 2026-12-01)             |
| `pnpm build`                                | tsdown → `dist/` (esm + cjs + d.ts + maps); runs publint and attw  | verified (exit 0, 2026-12-01)             |
| `pnpm test` / `pnpm exec vitest run <file>` | Vitest in the Node environment                                     | verified (exit 0, 2026-12-01)             |
| `pnpm test:scripts`                         | `node:test` for the release version check (Node 22, 24, 26)        | verified (exit 0, 2026-12-01)             |
| `pnpm site`                                 | Introduction page on Vite, served under `/Develog/`                | verified (served, 2026-12-01)             |
| `pnpm site:build`                           | Production build of the page into `site/dist/` with source maps    | verified (exit 0, 2026-12-01)             |
| `pnpm changeset`                            | Add a release note for npm-visible changes                         | unverified (interactive)                  |
| `pnpm changeset status`                     | Show the pending version bump                                      | verified (exit 0, 2026-12-01)             |
| `pnpm release:check v<version>`             | Check `package.json` is at the tag's version                       | verified (exit 1 on mismatch, 2026-12-01) |
| `actionlint .github/workflows/*.yml`        | Lint workflow files after editing them (not a project dependency)  | verified (exit 0, 2026-12-01)             |

## Architecture rules the code does not enforce

- **Side effects live only in `src/runtime.ts`.** It is the one place that touches `console`,
  `location`, `localStorage`, `process.env`, and the clock. Everything else receives a `Runtime`
  through `createLoggerWith(runtime, options)`, which is also how tests inject fakes.
- **Output methods are bound, never wrapped.** `log`/`info`/`warn`/`error`/`debug`/`trace`/`group*`
  are getters returning `console.x.bind(console, ...prefix)`. A wrapper function would show the
  library as the devtools call site, which is the main reason 2.0 exists. The `호출 위치 보존` tests
  in `tests/logger.test.ts` fail if a library frame appears in the console call's stack.
- **Settings are decided once.** `createLoggerWith` resolves the runtime switch, `enabled`, filter,
  level, prefix, timestamp, and color into one `Settings` object shared by the root and every
  child. Do not add per-call lookups of storage or location.
- **Label keys never include the timestamp or color.** `time*`/`count*` keys are
  `[prefix:ns] label` so start and end calls match.
- **Public surface is exactly `createLogger`, `develog`, `detectEnvironment`, and the types in
  `src/types.ts`.** `tests/index.test.ts` pins the runtime exports. `createLoggerWith` and
  everything in `runtime.ts` are internal.
- **The site imports `src/` directly, including the internal `createLoggerWith`.** The demo
  panel is a `Runtime` whose console draws into the page, so it shows the library's real output.
  Changing `Runtime` or `createLoggerWith` means updating `site/src/console-panel.ts` and
  `site/src/main.ts`; `pnpm check-types` covers both.
- **Outside a browser, do not touch `localStorage`.** Node 25+ prints an ExperimentalWarning on
  access, which would leak into SSR users' logs. `defaultRuntime` reads only `process.env` there.

## Generated and copied files

| File             | Source            | Regenerate               | Gate                            |
| ---------------- | ----------------- | ------------------------ | ------------------------------- |
| `dist/`          | `src/`            | `pnpm build`             | publint + attw inside the build |
| `CHANGELOG.md`   | `.changeset/*.md` | `pnpm changeset:version` | release PR review               |
| `pnpm-lock.yaml` | `package.json`    | `pnpm install`           | CI `--frozen-lockfile`          |
| `site/dist/`     | `site/` + `src/`  | `pnpm site:build`        | CI build step; Pages deploy     |

## Gates

CI (`.github/workflows/ci.yml`, Node 22 and 24) runs format:check, build, lint, check-types, test,
`pnpm test:scripts`, and the site build. `release.yml` reruns the same gate on a `v*` tag before
drafting a release; `publish.yml` publishes only when a person publishes that draft.
`pages.yml` builds `site/` and deploys it to GitHub Pages on pushes to `main` that touch the site,
`src/`, or dependencies. It needs **Settings → Pages → Source: GitHub Actions** once.

## Pitfalls

- **pnpm 12 rejects packages younger than its minimum release age.** Adding a version published in
  the last day makes pnpm write dozens of `minimumReleaseAgeExclude` entries into
  `pnpm-workspace.yaml`, and a later install rejects the lockfile. Pick a version past the cutoff
  instead of growing the exclude list.
- **`node --test <directory>` only works on Node 26.** Node 22 and 24 fail with `Cannot find
  module .../scripts`, which broke the first CI run. `pnpm test:scripts` passes a quoted glob,
  which `node:test` expands itself on every supported version.
- **TypeScript targets the ES2022 lib.** oxlint bans mutating `sort()` and `toSorted` is not in the
  lib; compare order-independent results as `Set`s.
- **There is no `@types/node`.** `src/runtime.ts` declares the minimal `process` shape it reads.
  Do not add Node types to library code; it is a browser library.
- **Vite's dev client wraps `console.warn` and `console.error`.** A CDP probe of the dev server
  shows `/@vite/client` as the top frame for those two; the next frame is the caller. Check call
  sites on `pnpm site:build` output when the dev client gets in the way.
- **The Pages base path is `/Develog/`, capitalized like the repository.** A lowercase base
  breaks every asset URL on GitHub Pages. The `site` and `site:build` scripts pass `--base`.
- **The site build needs source maps.** The page promises that devtools links lines to
  `main.ts`; without `--sourcemap` the deployed bundle shows `index-<hash>.js` instead.
- **oxfmt formats Markdown and HTML too.** Run `pnpm format` after editing docs or
  `site/index.html`, or `format:check` fails in CI.

## Conventions

- Test titles and implementation comments are in Korean; follow the file you are editing.
- `docs/rfc-*.md` is in Korean; `docs/migration-*.md`, `docs/releasing.md`, and the root
  `README.md` are in English. `docs/README.ko.md` and `docs/README.en.md` describe the same API and
  change together.
- npm-visible changes need a changeset (`patch` fix, `minor` feature, `major` breaking) and, when
  breaking, a row in the migration guide.
- Branch prefixes (`feat/`, `fix/`, `docs/`, `ci/`, `chore/`, `refactor/`, `rewrite/`, `test/`,
  `release/`) drive PR labels and release-note sections (`.github/labeler.yml`).

<!-- omh:agent-instructions:end -->
