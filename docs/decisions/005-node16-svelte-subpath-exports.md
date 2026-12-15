# ADR 005: `attw` `node16-esm` Verification & `.svelte` Subpath Exports

## Context

`svelte-package` compiles `.ts` / `.svelte.ts` files to `.js` + `.d.ts` and emits `.svelte` component sources alongside `.svelte.d.ts` declaration files. Standard `svelte-package` packages export `.svelte` re-exports from their subpath entrypoints (`index.js` → `export { default as Root } from './root/SwitchRoot.svelte'`).

When running `@arethetypeswrong/cli` (`attw --profile esm-only`):

- Under the `bundler` resolution profile (used by Vite, SvelteKit, Astro, Rollup, esbuild), all entrypoints—including `.svelte` files—must resolve with **zero** problems.
- Under the `node16-esm` resolution profile, TypeScript's `node16` resolver does not natively recognize `.svelte` file extensions on relative specifiers inside `.d.ts` files (even though `.svelte.d.ts` exists on disk), reporting `InternalResolutionError` for `.svelte` re-exports.

## Decision

1. All relative `.ts` and `.svelte.ts` imports in `src/` MUST use explicit `.js` extensions so `node16-esm` resolves every TypeScript and runtime JS module cleanly with zero errors.
2. `scripts/verify-package.mjs` runs `attw --profile esm-only --format json` and fails closed:
   - Requires `json.entrypoints` to exist and contain at least one entrypoint.
   - Requires `Array.isArray(json.problems)`.
   - Fails on **any** `bundler` problem.
   - Fails on **any** `node16-esm` problem unless it is strictly `InternalResolutionError` whose specifier ends in `.svelte`.
