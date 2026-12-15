# Quick Start

Install `svelte-base-ui` in any Svelte 5 (`>= 5.58.0`) or SvelteKit project:

```bash
pnpm add svelte-base-ui@next
```

## Tree-Shakable Subpath Imports

Import each component from its dedicated subpath for optimal bundle size:

```svelte
<script lang="ts">
  import { Dialog } from 'svelte-base-ui/dialog';

  let open = $state(false);
</script>

<Dialog.Root bind:open>
  <Dialog.Trigger class="btn">Open dialog</Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Backdrop class="backdrop" />
    <Dialog.Popup class="popup">
      <Dialog.Title>Notifications</Dialog.Title>
      <Dialog.Description>Choose how you want to be notified.</Dialog.Description>
      <Dialog.Close class="btn">Done</Dialog.Close>
    </Dialog.Popup>
  </Dialog.Portal>
</Dialog.Root>
```

## Two-Way Binding, Controlled & Uncontrolled State

Every stateful component supports all three modes seamlessly:

- **Uncontrolled:** `<Switch.Root defaultChecked />`
- **Two-way bound:** `<Switch.Root bind:checked />`
- **Controlled / locked with cancellation:**
  ```svelte
  <Switch.Root
    checked={enabled}
    onCheckedChange={(next, details) => {
      if (!canChange) details.cancel();
      else enabled = next;
    }}
  />
  ```

## Imperative Actions (`bind:this`)

Popup and Form roots expose imperative methods directly on the component instance:

```svelte
<script lang="ts">
  import { Popover } from 'svelte-base-ui/popover';

  let popover: ReturnType<typeof Popover.Root> | undefined;
</script>

<Popover.Root bind:this={popover}>
  <!-- call popover?.close() or popover?.unmount() -->
</Popover.Root>
```
