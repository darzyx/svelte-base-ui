#!/usr/bin/env node
/**
 * Runs Are The Types Wrong (`attw --profile esm-only --format json`) and enforces:
 * - Fail-closed schema validation: requires non-empty `entrypoints` and an array of `problems`.
 * - Zero problems in `bundler` resolution across all entrypoints.
 * - Zero problems in `node16-esm` resolution EXCEPT `.svelte` arbitrary extension imports
 *   (documented in docs/decisions/005-node16-svelte-subpath-exports.md).
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

// Ensure no test files or fixtures leaked into dist/
const distDir = path.resolve('dist');
const leakedFiles = [];
function scanForLeaks(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__fixtures__' || (dir === distDir && entry.name === 'test')) {
        leakedFiles.push(path.relative(distDir, full));
      } else {
        scanForLeaks(full);
      }
    } else if (/\.test\.|\.spec\.|test-utils\./.test(entry.name)) {
      leakedFiles.push(path.relative(distDir, full));
    }
  }
}
scanForLeaks(distDir);
if (leakedFiles.length > 0) {
  console.error('Package dist/ contains leaked test/fixture files:', leakedFiles);
  process.exit(1);
}

let raw;
try {
  raw = execFileSync(
    'pnpm',
    ['exec', 'attw', '--pack', '.', '--profile', 'esm-only', '--format', 'json'],
    {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 32 * 1024 * 1024,
    },
  );
} catch (err) {
  raw = err.stdout?.toString?.() ?? '';
  if (!raw.trim()) {
    console.error(err.stderr?.toString?.() ?? err.message);
    process.exit(1);
  }
}

let report;
try {
  report = JSON.parse(raw);
} catch (err) {
  console.error('attw output was not valid JSON:', err.message);
  process.exit(1);
}

const analysis = report?.analysis ?? report;
if (!analysis || typeof analysis !== 'object') {
  console.error('attw JSON shape unexpected: missing analysis object.');
  process.exit(1);
}

const entrypoints = analysis.entrypoints;
if (!entrypoints || typeof entrypoints !== 'object' || Object.keys(entrypoints).length === 0) {
  console.error('attw JSON shape unexpected: expected at least one entrypoint.');
  process.exit(1);
}

let problems;
if (Array.isArray(analysis.problems)) {
  problems = analysis.problems;
} else if (report?.problems && typeof report.problems === 'object') {
  const values = Object.values(report.problems);
  if (!values.every((v) => Array.isArray(v))) {
    console.error('attw JSON shape unexpected: problems map contains non-array values.');
    process.exit(1);
  }
  problems = values.flat();
} else {
  console.error('attw JSON shape unexpected: missing problems array.');
  process.exit(1);
}

const failures = [];

for (const problem of problems) {
  const kind = problem.kind;
  const resKind = problem.resolutionKind ?? problem.resolutionOption;
  if (resKind === 'node10' || resKind === 'node16-cjs') {
    continue;
  }
  if (
    kind === 'InternalResolutionError' &&
    (resKind === 'node16' || resKind === 'node16-esm') &&
    typeof problem.moduleSpecifier === 'string' &&
    problem.moduleSpecifier.endsWith('.svelte')
  ) {
    continue;
  }
  failures.push(problem);
}

if (failures.length > 0) {
  console.error('attw package verification failed:');
  for (const f of failures) {
    console.error(' ', JSON.stringify(f));
  }
  process.exit(1);
}

const entryCount = Object.keys(entrypoints).length;
console.log(
  `attw verified ${entryCount} entrypoints cleanly (bundler: 0 errors, node16-esm JS/TS: 0 errors).`,
);
