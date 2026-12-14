# svelte-base-ui

An unstyled, accessible Svelte 5 component library—an independent, idiomatic Svelte 5 port of [MUI Base UI](https://github.com/mui/base-ui).

> **Disclaimer & Attribution:** `svelte-base-ui` is an unofficial, community-maintained derivative work of [MUI Base UI](https://base-ui.com) (`mui/base-ui@v1.9.0`), licensed under the [MIT License](./LICENSE). It is not affiliated with or endorsed by MUI. Full credit goes to the MUI Base UI team and contributors for the original design, accessibility research, cross-browser workarounds, and test suite.

## Why `svelte-base-ui`?

- **Base UI's battle-tested UX and accessibility:** Faithful WAI-ARIA contracts, keyboard interactions, roving focus, scroll locking, Floating UI positioning, `data-*` state attributes, CSS custom properties, and cross-browser workarounds (Chromium, WebKit/Safari, Firefox, RTL, Shadow DOM).
- **Idiomatic Svelte 5 from the ground up:** Built natively with Svelte 5 Runes (`$state`, `$derived`, `$bindable`, `$props.id()`), Snippets (`render` snippets), and Attachments (`{@attach}`, `createAttachmentKey()`). Zero React shims or legacy Svelte 4 syntax.
- **SSR & hydration first-class:** Safe server rendering, stable `$props.id()` ARIA relationships, `PrehydrationScript` support, and hydration verification built into the conformance test suite.
- **Tree-shakable & lean:** Subpath imports (`svelte-base-ui/dialog`, `svelte-base-ui/popover`, etc.), `"sideEffects": false`, and minimal runtime dependencies (`@floating-ui/dom`, `@floating-ui/utils`).

## Requirements

- Svelte `>= 5.40.0`

## Installation

```bash
pnpm add svelte-base-ui
```

## Documentation

- [Differences from MUI Base UI](./docs/DIFFERENCES.md)
- [Upstream Parity Ledger (`mui/base-ui@v1.9.0`)](./docs/UPSTREAM.md)
- [Architecture Decision Records](./docs/decisions/)
- [Component Reference](./docs/components/)

## Development

```bash
pnpm install
pnpm check          # svelte-check + tsc --noEmit
pnpm lint           # ESLint
pnpm test:unit      # Vitest jsdom suite
pnpm test:ssr       # Vitest SSR & hydration suite
pnpm test:browser   # Playwright Chromium real-browser suite
pnpm test:browser:all # Chromium + WebKit + Firefox
pnpm build          # svelte-package + copy markdown docs
pnpm test:package   # publint + attw --profile esm-only
```

## License

[MIT](./LICENSE) — preserves `Copyright (c) 2019 Material-UI SAS` alongside `svelte-base-ui` contributors.
