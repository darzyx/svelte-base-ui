# Contributing to `svelte-base-ui`

Thank you for your interest in contributing to `svelte-base-ui`!

## Guiding Philosophy

Please read [AGENTS.md](./AGENTS.md) before opening a PR—it documents our North Star, core engineering principles, Svelte 5 standards, and canonical verification checklist.

Key rules in brief:

- **Match upstream behavior by default** (`mui/base-ui@v1.9.0`, commit `ad7ecda5296b0295b41a51ecb01fce6204acd099`).
- **Use modern Svelte 5 idioms** (runes, snippets, attachments, `$props.id()`, `createContext`). Never introduce Svelte 4 syntax.
- **Document divergences & upstream bug fixes** in [docs/DIFFERENCES.md](./docs/DIFFERENCES.md) (with regression tests for every bug fix).
- **Update parity tracking** in [docs/UPSTREAM.md](./docs/UPSTREAM.md) and component docs in `docs/components/`.

## Local Setup

```bash
pnpm install
pnpm exec playwright install chromium webkit firefox
```

## Verification Before Submitting

```bash
pnpm lint
pnpm check
pnpm test:unit
pnpm test:ssr
pnpm test:browser:all
pnpm build
pnpm test:package
```
