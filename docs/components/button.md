# Button

An accessible button component supporting `focusableWhenDisabled` and `nativeButton` polymorphic rendering.

```svelte
<script lang="ts">
  import { Button } from 'svelte-base-ui/button';
</script>

<Button onclick={() => console.log('clicked')}>Save</Button>
<Button disabled focusableWhenDisabled>Saving…</Button>
```

## Props

- `disabled`: `boolean` (default `false`)
- `focusableWhenDisabled`: `boolean` (default `false`) — keeps button tabbable with `aria-disabled="true"` while blocking clicks/Enter/Space.
- `nativeButton`: `boolean` (default `true`) — set `false` when rendering a non-`<button>` via `render`.
- `render`, `class`, `style`, `ref` (`bind:ref`), standard `<button>` attributes.

## Data Attributes

- `data-disabled`
