#!/usr/bin/env node
// Fails unless package.json has the version named by the tag.
// Usage: node scripts/check-release-version.mjs v1.2.3
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export function releaseVersion(tag) {
  const match = /^v(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/.exec(tag ?? '');
  if (match === null) throw new Error(`Tag must look like v1.2.3 or v1.2.3-beta.1, got "${tag}".`);
  return match[1];
}

export function readPackageVersion(root) {
  return JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    const version = releaseVersion(process.argv[2]);
    const actual = readPackageVersion(process.cwd());
    if (actual !== version) {
      throw new Error(`Tag v${version} does not match package.json version ${actual}.`);
    }
    console.log(`v${version} matches package.json.`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
