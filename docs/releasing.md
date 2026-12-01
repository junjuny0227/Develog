# Releasing

A release is one `v<version>` tag, one GitHub release, and one npm publish of `develog`.

```text
version PR merged → push tag v1.2.3 → release.yml: version check, quality gate, draft release
→ maintainer edits Highlights and clicks Publish → publish.yml: npm publish over OIDC
```

npm publishing happens only after a person publishes the draft. A published npm version cannot be
reused, so the draft is the review point.

## One-time setup

Done by the maintainer, not by agents or workflows.

1. GitHub: **Settings → Environments → New environment** named `npm`. Optionally restrict it to
   tags matching `v*`.
2. npmjs.com, package `develog`: **Settings → Trusted publishing → GitHub Actions** with user
   `junjuny0227`, repository `develog`, workflow filename `publish.yml`, environment `npm`, and
   under **Allowed actions** tick **Allow npm publish**. Without the tick the publish step fails
   with `E403`.
3. **Publishing access**: choose **Require two-factor authentication and disallow tokens**. Trusted
   publishing keeps working; a manual `npm publish` with a 2FA code remains the fallback.

## Every release

1. **Version PR.** On a `release/v<version>` branch, run `pnpm changeset:version`. It applies the
   pending changesets, bumps the version, and writes `CHANGELOG.md`. Merge once CI passes.
2. **Tag.** On an up-to-date `main`:

   ```sh
   pnpm release:check v1.2.3   # package.json must already be at 1.2.3
   git tag v1.2.3
   git push origin v1.2.3
   ```

   A tag with a prerelease suffix (`v1.3.0-beta.1`) creates a prerelease and publishes under the
   `next` dist-tag.

3. **Draft.** The **Draft release** workflow checks the version, runs the same gate as CI, and
   creates a draft named `develog <version>`.
4. **Highlights.** Add a `## Highlights` section at the top of the draft in English: a bold first
   sentence per item, then a short explanation.
5. **Publish.** Click **Publish release**. The **Publish to npm** workflow builds the tag and runs
   `pnpm publish` with provenance. Check the run, then `npm view develog@<version> dist.attestations`.
