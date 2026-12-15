# svelte-base-ui

[![CI](https://github.com/darzyx/svelte-base-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/darzyx/svelte-base-ui/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

An unstyled, accessible Svelte 5 component library—an independent, idiomatic Svelte 5 port of [MUI Base UI](https://github.com/mui/base-ui).

> **Disclaimer & Attribution:** `svelte-base-ui` is an unofficial, community-maintained derivative work of [MUI Base UI](https://base-ui.com) (`mui/base-ui@v1.9.0`), licensed under the [MIT License](./LICENSE). It is not affiliated with or endorsed by MUI. Full credit goes to the MUI Base UI team and contributors for the original design, accessibility research, cross-browser workarounds, and test suite.

## Why `svelte-base-ui`?

- **Complete Base UI v1.9.0 coverage (44/44 public entrypoints):** All 38 unstyled components plus 6 providers/utilities—matching MUI Base UI on WAI-ARIA contracts, keyboard navigation, roving focus, scroll locking, Floating UI positioning, `data-*` state attributes, CSS custom properties, and cross-browser workarounds (Chromium, WebKit/Safari, Firefox, RTL, Shadow DOM).
- **Idiomatic Svelte 5 from the ground up:** Built natively with Svelte 5 Runes (`$state`, `$derived`, `$bindable`, `$props.id()`), Snippets (`render` snippets, `{#snippet item}`), and Attachments (`{@attach}`, `createAttachmentKey()`). Zero React shims or legacy Svelte 4 syntax.
- **SSR & hydration first-class:** Safe server rendering, deterministic `$props.id()` ARIA links, `PrehydrationScript` support, and real SSR-to-client hydration verification in the test suite.
- **Tree-shakable & lean:** Subpath imports (`svelte-base-ui/dialog`, `svelte-base-ui/select`, etc.), `"sideEffects": false`, and minimal runtime dependencies (`@floating-ui/dom`, `@floating-ui/utils`, and `esm-env`, which is already a direct dependency of `svelte`).

## Requirements

- Svelte `>= 5.58.0`

## Installation

```bash
pnpm add svelte-base-ui
```

## Quick Start

```svelte
<script lang="ts">
  import { Select } from 'svelte-base-ui/select';

  let fruit = $state<string | null>('apple');
</script>

<Select.Root bind:value={fruit}>
  <Select.Label>Favorite fruit</Select.Label>
  <Select.Trigger>
    <Select.Value placeholder="Choose a fruit…" />
    <Select.Icon />
  </Select.Trigger>
  <Select.Portal>
    <Select.Positioner sideOffset={6}>
      <Select.Popup>
        <Select.List>
          <Select.Item value="apple">
            <Select.ItemText>Apple</Select.ItemText>
            <Select.ItemIndicator>✓</Select.ItemIndicator>
          </Select.Item>
          <Select.Item value="banana">
            <Select.ItemText>Banana</Select.ItemText>
            <Select.ItemIndicator>✓</Select.ItemIndicator>
          </Select.Item>
        </Select.List>
      </Select.Popup>
    </Select.Positioner>
  </Select.Portal>
</Select.Root>
```

## Included Components (38) & Utilities (6)

| Category                   | Entrypoints                                                                                                                                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Inputs & Forms**         | `button`, `checkbox`, `checkbox-group`, `field`, `fieldset`, `form`, `input`, `number-field`, `otp-field`, `radio`, `radio-group`, `slider`, `switch`, `toggle`, `toggle-group` |
| **Selection & Search**     | `autocomplete`, `combobox`, `select`                                                                                                                                            |
| **Menus & Navigation**     | `context-menu`, `menu`, `menubar`, `navigation-menu`, `tabs`, `toolbar`                                                                                                         |
| **Overlays & Feedback**    | `alert-dialog`, `dialog`, `drawer`, `popover`, `preview-card`, `toast`, `tooltip`                                                                                               |
| **Layout & Data Display**  | `accordion`, `avatar`, `collapsible`, `meter`, `progress`, `scroll-area`, `separator`                                                                                           |
| **Providers & Primitives** | `csp-provider`, `direction-provider`, `merge-props`, `types`, `unstable-use-media-query`, `use-render`                                                                          |

## Documentation

- [Quick Start](./docs/overview/quick-start.md)
- [Styling & Animation](./docs/overview/styling.md)
- [Accessibility](./docs/overview/accessibility.md)
- [Forms & Validation](./docs/overview/forms.md)
- [Differences from MUI Base UI](./docs/DIFFERENCES.md)
- [Upstream Parity Ledger (`mui/base-ui@v1.9.0`)](./docs/UPSTREAM.md)
- [Architecture Decision Records](./docs/decisions/)
- [Component Reference](./docs/components/)
- [LLMs Index](./docs/llms.txt)

## Development

```bash
pnpm install
pnpm check              # svelte-check + tsc --noEmit
pnpm lint               # ESLint
pnpm test:unit          # Vitest jsdom + SSR hydration suite
pnpm test:ssr           # Vitest Node SSR suite
pnpm test:browser       # Playwright Chromium real-browser suite
pnpm test:browser:all   # Chromium + WebKit + Firefox
pnpm build              # svelte-package + copy markdown docs
pnpm test:package       # publint + attw --profile esm-only
pnpm --filter @svelte-base-ui/playground dev # Interactive playground
```

## License

[MIT](./LICENSE) — preserves `Copyright (c) 2019 Material-UI SAS` alongside `svelte-base-ui` contributors.
