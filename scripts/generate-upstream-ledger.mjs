#!/usr/bin/env node
/**
 * Mechanically audits upstream mui/base-ui@v1.10.0 against packages/svelte-base-ui
 * and writes docs/UPSTREAM.md.
 *
 * Usage:
 *   UPSTREAM_DIR=/path/to/base-ui node scripts/generate-upstream-ledger.mjs
 *   (defaults to .upstream/base-ui)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const upstreamDir = process.env.UPSTREAM_DIR
  ? path.resolve(process.env.UPSTREAM_DIR)
  : path.join(repoRoot, '.upstream', 'base-ui');

if (!fs.existsSync(upstreamDir)) {
  console.error(`Upstream directory not found: ${upstreamDir}`);
  console.error('Set UPSTREAM_DIR or clone mui/base-ui@v1.10.0 into .upstream/base-ui.');
  process.exit(1);
}

const upstreamPkg = JSON.parse(
  fs.readFileSync(path.join(upstreamDir, 'packages', 'react', 'package.json'), 'utf8'),
);
const localPkg = JSON.parse(
  fs.readFileSync(path.join(repoRoot, 'packages', 'svelte-base-ui', 'package.json'), 'utf8'),
);
const localExports = new Set(Object.keys(localPkg.exports ?? {}));
const localSrcRoot = path.join(repoRoot, 'packages', 'svelte-base-ui', 'src');
const upstreamSrcRoot = path.join(upstreamDir, 'packages', 'react', 'src');

const OMITTED_INTERNALS = new Set([
  './internals/temporal',
  './internals/temporal-adapter-date-fns',
  './internals/useRenderElement',
  './internals/resolveValueLabel',
]);

// Explicitly track components currently at Spike / Partial parity so the ledger is always honest.
const SPIKE_EXPORTS = new Set();

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

function countTests(files) {
  let testFiles = 0;
  let browserTestFiles = 0;
  let testCases = 0;
  for (const file of files) {
    if (!/\.test\.|\.spec\./.test(file)) continue;
    testFiles += 1;
    const content = fs.readFileSync(file, 'utf8');
    if (content.includes('isJSDOM') || file.includes('.browser.test.')) {
      browserTestFiles += 1;
    }
    const matches = content.match(/\b(?:it|test)(?:\.(?:skip|only|skipIf|runIf|each))?\s*\(/g);
    testCases += matches ? matches.length : 0;
  }
  return { testFiles, browserTestFiles, testCases };
}

const allUpstreamExports = Object.keys(upstreamPkg.exports).filter(
  (key) => key !== '.' && key !== './package.json',
);
const publicExports = allUpstreamExports.filter((k) => !k.startsWith('./internals/'));
const internalExports = allUpstreamExports.filter((k) => k.startsWith('./internals/'));

let portedPublic = 0;
let spikePublic = 0;
let portedInternal = 0;

const publicRows = publicExports.map((exp) => {
  const rel = exp.slice(2);
  const upFiles = walkFiles(path.join(upstreamSrcRoot, rel));
  const upStats = countTests(upFiles);
  const locFiles = walkFiles(path.join(localSrcRoot, rel));
  const locStats = countTests(locFiles);
  const hasDoc =
    fs.existsSync(path.join(repoRoot, 'docs', 'components', `${rel}.md`)) ||
    fs.existsSync(path.join(repoRoot, 'docs', 'utils', `${rel}.md`));
  const existsLocally = localExports.has(exp);
  let status = 'Pending';
  if (existsLocally) {
    if (SPIKE_EXPORTS.has(exp)) {
      status = 'Spike (awaiting Phase 3 floating engine)';
      spikePublic += 1;
    } else {
      status = 'Ported';
      portedPublic += 1;
    }
  }
  const ratio =
    upStats.testCases > 0
      ? `${Math.round((locStats.testCases / upStats.testCases) * 100)}%`
      : locStats.testCases > 0
        ? '100%'
        : '—';
  return `| \`${exp}\` | ${status} | ${upStats.testFiles} (${upStats.testCases} cases, ${upStats.browserTestFiles} browser) | ${locStats.testFiles} (${locStats.testCases} cases, ${locStats.browserTestFiles} browser) | ${ratio} | ${hasDoc ? 'Yes' : 'No'} |`;
});

const internalRows = internalExports.map((exp) => {
  const isOmitted = OMITTED_INTERNALS.has(exp);
  const isPorted = localExports.has(exp);
  if (isPorted) portedInternal += 1;
  const status = isOmitted ? 'Omitted (see DIFFERENCES.md)' : isPorted ? 'Ported' : 'Pending';
  return `| \`${exp}\` | ${status} |`;
});

const e2eFiles = walkFiles(path.join(upstreamDir, 'test', 'e2e'));
const e2eStats = countTests(e2eFiles);
const floatingFiles = walkFiles(path.join(upstreamSrcRoot, 'utils', 'popups'));
const floatingStats = countTests(floatingFiles);
const localFloatingFiles = [
  ...walkFiles(path.join(localSrcRoot, 'floating')),
  ...walkFiles(path.join(localSrcRoot, 'utils', 'popups')),
];
const localFloatingStats = countTests(localFloatingFiles);
const utilsFiles = [
  ...walkFiles(path.join(upstreamDir, 'packages', 'utils', 'src')),
  ...walkFiles(path.join(upstreamSrcRoot, 'utils')).filter(
    (file) => !file.startsWith(path.join(upstreamSrcRoot, 'utils', 'popups') + path.sep),
  ),
];
const utilsStats = countTests(utilsFiles);
const localUtilsFiles = [
  ...walkFiles(path.join(localSrcRoot, 'utils')).filter(
    (file) => !file.startsWith(path.join(localSrcRoot, 'utils', 'popups') + path.sep),
  ),
  ...walkFiles(path.join(localSrcRoot, 'drawer', 'utils')),
  ...walkFiles(path.join(localSrcRoot, 'preview-card', 'utils')),
  ...walkFiles(path.join(localSrcRoot, 'scroll-area', 'utils')),
];
const localUtilsStats = countTests(localUtilsFiles);
const internalsFiles = walkFiles(path.join(upstreamSrcRoot, 'internals'));
const internalsStats = countTests(internalsFiles);
const localInternalsFiles = walkFiles(path.join(localSrcRoot, 'internals'));
const localInternalsStats = countTests(localInternalsFiles);

const localSharedTests = countTests(walkFiles(path.join(localSrcRoot, 'test')));
const allLocalTests = countTests(walkFiles(localSrcRoot));

const markdown = `# Upstream Parity Ledger

> Mechanically generated by \`scripts/generate-upstream-ledger.mjs\`. Do not edit by hand.

- **Upstream Repository:** [mui/base-ui](https://github.com/mui/base-ui)
- **Pinned Version:** \`v1.10.0\`
- **Pinned Commit SHA:** \`37df60d928737a60a7068da7adf8e7513147ee25\`
- **Public Exports Implemented:** ${portedPublic} / ${publicExports.length} (${spikePublic} spike)
- **Internal Exports Implemented:** ${portedInternal} / ${internalExports.length - OMITTED_INTERNALS.size} (${OMITTED_INTERNALS.size} intentionally omitted)
- **Total Local Test Files:** ${allLocalTests.testFiles} files (${allLocalTests.testCases} explicit \`it/test\` cases, plus conformance & SSR hydration assertions generated by \`describeConformance\`, across unit, SSR, and 3-engine Playwright browser suites)

## Subsystems

| Subsystem | Upstream Tests | Local Tests |
| --- | --- | --- |
| \`utils\` (\`@base-ui/utils\` + \`react/src/utils\`) | ${utilsStats.testFiles} files (${utilsStats.testCases} cases) | ${localUtilsStats.testFiles} files (${localUtilsStats.testCases} cases) |
| \`internals\` (\`react/src/internals\`) | ${internalsStats.testFiles} files (${internalsStats.testCases} cases) | ${localInternalsStats.testFiles} files (${localInternalsStats.testCases} cases) |
| \`floating\` / \`utils/popups\` | ${floatingStats.testFiles} files (${floatingStats.testCases} cases) | ${localFloatingStats.testFiles} files (${localFloatingStats.testCases} cases) |
| Shared tier, SSR & 3-engine browser suites (\`src/test/\`) | ${e2eStats.testFiles} e2e files (${e2eStats.testCases} cases) | ${localSharedTests.testFiles} files (${localSharedTests.testCases} cases, ${localSharedTests.browserTestFiles} browser) |
| \`test/regressions\` (visual screenshot diffs) | Omitted (depends on MUI Argos docs infra) | N/A |

## Public Entrypoints (${publicExports.length})

> Note: \`Local Tests\` counts tests co-located inside \`src/<component>/\`. Each component also runs the shared \`describeConformance\` suite (8 cases including real SSR hydration) plus cross-component integration, SSR, and Playwright browser tests in \`src/test/\`. Upstream test counts include React-specific tests (StrictMode, \`forwardRef\`, element cloning).

| Entrypoint | Impl Status | Upstream Tests | Local Co-located Tests | Co-located Ratio | Docs |
| --- | --- | --- | --- | --- | --- |
${publicRows.join('\n')}

## Internal Subpath Exports (${internalExports.length})

| Entrypoint | Status |
| --- | --- |
${internalRows.join('\n')}
`;

fs.mkdirSync(path.join(repoRoot, 'docs'), { recursive: true });
fs.writeFileSync(path.join(repoRoot, 'docs', 'UPSTREAM.md'), markdown);
console.log(
  `Wrote docs/UPSTREAM.md (${portedPublic}/${publicExports.length} public ported, ${spikePublic} spike, ${portedInternal}/${internalExports.length - OMITTED_INTERNALS.size} internal).`,
);
