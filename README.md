# svelte-base-ui

[![CI](https://github.com/darzyx/svelte-base-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/darzyx/svelte-base-ui/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/svelte-base-ui/next)](https://www.npmjs.com/package/svelte-base-ui)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

Unstyled, accessible UI components for Svelte 5, ported from [Base UI](https://base-ui.com).

The components handle focus management, keyboard navigation, ARIA attributes, popup positioning, scroll locking, and form integration. You bring the markup and the CSS. Behavior follows Base UI v1.9.0, with an API written for Svelte 5: `bind:open` instead of controlled-prop boilerplate, snippets instead of render props, and `class` instead of `className`.

This is an unofficial port. It is not affiliated with or endorsed by MUI.

## Status

`1.0.0-rc.1` is a release candidate. All 38 Base UI components and 6 utilities are ported along with their upstream test suites, which run in Chromium, WebKit, and Firefox as well as against SSR hydration. What remains before 1.0.0 is manual testing on real iOS devices and with VoiceOver and NVDA. If something behaves differently from Base UI, please [open an issue](https://github.com/darzyx/svelte-base-ui/issues).

## Install

```bash
pnpm add svelte-base-ui@next
# or: npm install svelte-base-ui@next
```

Requires Svelte 5.58 or later. Works with SvelteKit and server rendering. The package ships no CSS.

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

A few things to notice:

- `bind:open` stays in sync however the popover opens or closes: via the trigger, Escape, clicking outside, or your own code.
- State is exposed as data attributes (`data-open`, `data-side`, `data-disabled`, and so on). `data-starting-style` and `data-ending-style` are set during enter and exit, and the popup stays mounted until its exit transition finishes, so plain CSS transitions work without a JS animation library.
- The positioner sets CSS variables such as `--transform-origin`, `--anchor-width`, and `--available-height`.
- Because elements are rendered inside library components, Svelte's scoped styles won't match them. Use `:global(...)`, a global stylesheet, or utility classes (`class="data-[open]:opacity-100"` in Tailwind).

Import each component from its own subpath (`svelte-base-ui/popover`). Everything is also re-exported from `svelte-base-ui`, and the package is marked side-effect free.

## Controlling and cancelling changes

Every `on*Change` callback receives the next value and an `eventDetails` object with a `reason` and a `cancel()` method:

```svelte
<Dialog.Root
  bind:open
  onOpenChange={(next, details) => {
    if (!next && details.reason === 'outside-press' && hasUnsavedChanges) {
      details.cancel();
    }
  }}
>
  <!-- ... -->
</Dialog.Root>
```

## Rendering your own element

Pass a `render` snippet to swap the default element, and spread `props` onto whatever you render:

```svelte
<Popover.Trigger>
  {#snippet render(props, state)}
    <IconButton {...props} icon="bell" active={state.open} />
  {/snippet}
</Popover.Trigger>
```

`props` carries the event handlers, ARIA attributes, and element attachments, so a custom component needs to forward its rest props to its root element. If the rendered element isn't a `<button>`, set `nativeButton={false}` on the part.

## Components

Forms: [Button](./docs/components/button.md), [Checkbox](./docs/components/checkbox.md), [Checkbox Group](./docs/components/checkbox-group.md), [Field](./docs/components/field.md), [Fieldset](./docs/components/fieldset.md), [Form](./docs/components/form.md), [Input](./docs/components/input.md), [Number Field](./docs/components/number-field.md), [OTP Field](./docs/components/otp-field.md), [Radio](./docs/components/radio.md), [Radio Group](./docs/components/radio-group.md), [Slider](./docs/components/slider.md), [Switch](./docs/components/switch.md), [Toggle](./docs/components/toggle.md), [Toggle Group](./docs/components/toggle-group.md)

Selection: [Autocomplete](./docs/components/autocomplete.md), [Combobox](./docs/components/combobox.md), [Select](./docs/components/select.md)

Menus and navigation: [Context Menu](./docs/components/context-menu.md), [Menu](./docs/components/menu.md), [Menubar](./docs/components/menubar.md), [Navigation Menu](./docs/components/navigation-menu.md), [Tabs](./docs/components/tabs.md), [Toolbar](./docs/components/toolbar.md)

Overlays: [Alert Dialog](./docs/components/alert-dialog.md), [Dialog](./docs/components/dialog.md), [Drawer](./docs/components/drawer.md), [Popover](./docs/components/popover.md), [Preview Card](./docs/components/preview-card.md), [Toast](./docs/components/toast.md), [Tooltip](./docs/components/tooltip.md)

Layout and display: [Accordion](./docs/components/accordion.md), [Avatar](./docs/components/avatar.md), [Collapsible](./docs/components/collapsible.md), [Meter](./docs/components/meter.md), [Progress](./docs/components/progress.md), [Scroll Area](./docs/components/scroll-area.md), [Separator](./docs/components/separator.md)

Utilities: [CSPProvider](./docs/utils/csp-provider.md), [DirectionProvider](./docs/utils/direction-provider.md), [mergeProps](./docs/utils/merge-props.md), [useRender](./docs/utils/use-render.md), [useMediaQuery](./docs/utils/unstable-use-media-query.md), and shared types from `svelte-base-ui/types`.

## Coming from Base UI

Behavior, keyboard handling, ARIA output, data attributes, and CSS variables match Base UI v1.9.0. The API adapts where Svelte has its own conventions:

- `class` and `for` instead of `className` and `htmlFor`. DOM events are lowercase (`onclick`), while Base UI callbacks keep their names (`onOpenChange`, `onValueChange`).
- `render` takes a snippet instead of a React element.
- State props support `bind:` (`bind:open`, `bind:value`, `bind:checked`), and `bind:ref` exposes the DOM element.
- Imperative actions (`close()`, `unmount()`, `validate()`) are methods on the component instance, accessed via `bind:this`, rather than `actionsRef`.
- `Combobox.List` and `Autocomplete.List` take an `item` snippet for rendering filtered items.

Every difference, including upstream bugs fixed here, is documented in [docs/DIFFERENCES.md](./docs/DIFFERENCES.md). [docs/UPSTREAM.md](./docs/UPSTREAM.md) tracks which upstream exports and tests have been ported.

## Documentation

- [Quick start](./docs/overview/quick-start.md)
- [Styling and animation](./docs/overview/styling.md)
- [Accessibility](./docs/overview/accessibility.md)
- [Forms and validation](./docs/overview/forms.md)
- [Component reference](./docs/components/)
- [llms.txt](./docs/llms.txt), a plain-text index of the docs for AI coding tools

## Contributing

```bash
pnpm install
pnpm exec playwright install chromium webkit firefox
pnpm --filter @svelte-base-ui/playground dev
```

Read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a pull request; it covers the test commands and conventions for matching upstream behavior. Design decisions live in [docs/decisions](./docs/decisions/). Report security issues as described in [SECURITY.md](./SECURITY.md).

## License and credits

[MIT](./LICENSE). svelte-base-ui is a derivative work of [Base UI](https://github.com/mui/base-ui) by MUI. The component design, accessibility behavior, browser workarounds, and test cases originate from that project, and the original Material-UI SAS copyright notice is preserved in [LICENSE](./LICENSE) alongside this project's.
