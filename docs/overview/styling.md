# Styling & Animation

`svelte-base-ui` ships zero CSS. Style components with plain CSS, Tailwind CSS, CSS Modules, or inline styles using Base UI's `data-*` state attributes and CSS custom properties.

## State Attributes (`data-*`)

Every DOM-rendering part exposes semantic state attributes matching MUI Base UI. Because component elements are rendered inside the library, Svelte's component-scoped `<style>` blocks will not match them unless wrapped in `:global(...)` (or styled via a global stylesheet or utility classes like Tailwind):

```css
:global(.switch[data-checked]) {
  background: #0f172a;
}

:global(.popup[data-open]) {
  opacity: 1;
  transform: scale(1);
}

:global(.popup[data-starting-style]),
:global(.popup[data-ending-style]) {
  opacity: 0;
  transform: scale(0.95);
}
```

## `class` and `style` Props

- `class` accepts any Svelte 5 `ClassValue` (string, array, object) **or** a state function `(state) => ClassValue`.
- `style` accepts a CSS string, a style object (`StyleProperties`), **or** a state function `(state) => string | StyleProperties`.
- Client-side inline styles are updated property-by-property so imperative styles (Floating UI `--anchor-width`, `--available-height`, `--transform-origin`, safe-polygon `pointer-events`, auto-resize dimensions) are never overwritten by reactive user styles.

## Polymorphic Rendering (`render` Snippet)

Replace the default DOM element of any part using a Svelte 5 `render` snippet (for links inside a menu, prefer `<Menu.LinkItem>`):

```svelte
<Popover.Trigger>
  {#snippet render(props, state)}
    <button {...props} type="button" class:open={state.open}> Notifications </button>
  {/snippet}
</Popover.Trigger>
```

Always spread `{...props}` onto the rendered element so internal refs, Floating UI wiring, and event handlers attach automatically.
