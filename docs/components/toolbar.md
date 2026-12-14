# Toolbar

A composite container for grouping buttons, links, inputs, toggle groups, and separators with roving keyboard focus.

## Anatomy

```svelte
<script lang="ts">
  import { Toolbar } from 'svelte-base-ui/toolbar';
</script>

<Toolbar.Root>
  <Toolbar.Button>Cut</Toolbar.Button>
  <Toolbar.Separator />
  <Toolbar.Group>
    <Toolbar.Link href="#docs">Docs</Toolbar.Link>
    <Toolbar.Input placeholder="Filter" />
  </Toolbar.Group>
</Toolbar.Root>
```

## Parts

- `Toolbar.Root`: `orientation`, `disabled`, `loopFocus`
- `Toolbar.Group`: `disabled`
- `Toolbar.Button`: `disabled`, `focusableWhenDisabled` (default `true`), `nativeButton`
- `Toolbar.Link`
- `Toolbar.Input`: `disabled`, `focusableWhenDisabled` (default `true`)
- `Toolbar.Separator`: defaults to the opposite orientation of `Toolbar.Root`
