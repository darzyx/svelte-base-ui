# svelte-base-ui

[![CI](https://github.com/darzyx/svelte-base-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/darzyx/svelte-base-ui/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/svelte-base-ui/next)](https://www.npmjs.com/package/svelte-base-ui)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

A complete Svelte 5 port of [Base UI](https://base-ui.com) v1.10.0. All 40 components and 6 utilities are ported along with the upstream test suite: 10,000+ tests across 600 files covering unit tests, SSR hydration, TypeScript type specs, and real browsers (Chromium, WebKit, and Firefox). Like Base UI, the components are unstyled and accessible, adapted to Svelte 5's component model.

This is an unofficial port and is not affiliated with or endorsed by MUI.

## Install

```bash
pnpm add svelte-base-ui@next
# or: npm install svelte-base-ui@next
```

Requires Svelte 5.58 or later. Ships no CSS and works with SvelteKit SSR. `1.0.0-rc.3` is a release candidate pending manual verification on real iOS hardware and with VoiceOver and NVDA.

## Example

```svelte
<script lang="ts">
  import { Popover } from 'svelte-base-ui/popover';

  let open = $state(false);
  let unread = $state(3);
</script>

<Popover.Root bind:open>
  <Popover.Trigger class="trigger">Notifications ({unread})</Popover.Trigger>
  <Popover.Portal>
    <Popover.Positioner sideOffset={8}>
      <Popover.Popup class="popup">
        <Popover.Title>Notifications</Popover.Title>
        <Popover.Description>You have {unread} unread messages.</Popover.Description>
        <button
          onclick={() => {
            unread = 0;
            open = false;
          }}
        >
          Mark all as read
        </button>
      </Popover.Popup>
    </Popover.Positioner>
  </Popover.Portal>
</Popover.Root>

<style>
  :global(.popup) {
    transform-origin: var(--transform-origin);
    transition:
      opacity 150ms,
      scale 150ms;
  }

  :global(.popup[data-starting-style]),
  :global(.popup[data-ending-style]) {
    opacity: 0;
    scale: 0.95;
  }
</style>
```

Import components from their subpath (`svelte-base-ui/popover`) or from the root (`svelte-base-ui`). Style elements with `:global(...)`, global CSS, or utility classes like Tailwind, since Svelte's scoped styles do not reach into library components.

## Documentation

- [Quick start](./docs/overview/quick-start.md)
- [Styling and animation](./docs/overview/styling.md)
- [Accessibility](./docs/overview/accessibility.md)
- [Forms and validation](./docs/overview/forms.md)
- [Component reference](./docs/components/)
- [Differences from Base UI](./docs/DIFFERENCES.md)
- [Upstream parity ledger](./docs/UPSTREAM.md)
- [llms.txt](./docs/llms.txt)
- [Contributing](./CONTRIBUTING.md) and [Security](./SECURITY.md)

## License

[MIT](./LICENSE). Derivative work of [Base UI](https://github.com/mui/base-ui) by MUI, preserving the original Material-UI SAS copyright notice in [LICENSE](./LICENSE).
