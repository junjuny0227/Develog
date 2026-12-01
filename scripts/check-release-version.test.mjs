import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { readPackageVersion, releaseVersion } from './check-release-version.mjs';

test('accepts release and prerelease tags', () => {
  assert.equal(releaseVersion('v2.0.0'), '2.0.0');
  assert.equal(releaseVersion('v2.1.0-beta.2'), '2.1.0-beta.2');
});

test('rejects tags that are not v-prefixed semver', () => {
  for (const tag of ['2.0.0', 'v2.0', 'release-2.0.0', '', undefined]) {
    assert.throws(() => releaseVersion(tag), /Tag must look like/);
  }
});

test('reads the version from package.json', () => {
  const dir = mkdtempSync(join(tmpdir(), 'develog-release-'));
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ version: '2.0.0' }));
  assert.equal(readPackageVersion(dir), '2.0.0');
});
