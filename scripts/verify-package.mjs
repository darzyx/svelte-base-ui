#!/usr/bin/env node
/**
 * Runs Are The Types Wrong (`attw --profile esm-only --format json`) and enforces:
 * - Zero problems in `bundler` resolution across all entrypoints.
 * - Zero problems in `node16-esm` resolution EXCEPT `.svelte` arbitrary extension imports
 *   (which require a Svelte bundler/compiler and cannot resolve under plain Node16 TS).
 */
import { execFileSync } from 'node:child_process';

let raw = '';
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

const report = JSON.parse(raw);
const analysis = report.analysis ?? report;
const problems = Array.isArray(analysis.problems)
  ? analysis.problems
  : Object.values(report.problems ?? {}).flat();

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

const entryCount = Object.keys(analysis.entrypoints ?? {}).length;
console.log(
  `attw verified ${entryCount} entrypoints cleanly (bundler: 0 errors, node16-esm JS/TS: 0 errors).`,
);
