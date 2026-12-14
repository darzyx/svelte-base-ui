# Dialog

A modal or non-modal dialog popup with focus trapping, scroll locking, nested dialog tracking (`--nested-dialogs`), and detached trigger handles.

## Import

```ts
import { Dialog } from 'svelte-base-ui/dialog';
```

## Anatomy

```svelte
<Dialog.Root>
  <Dialog.Trigger>Open Dialog</Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Backdrop />
    <Dialog.Viewport>
      <Dialog.Popup>
        <Dialog.Title>Edit profile</Dialog.Title>
        <Dialog.Description>Make changes to your account.</Dialog.Description>
        <Dialog.Close>Done</Dialog.Close>
      </Dialog.Popup>
    </Dialog.Viewport>
  </Dialog.Portal>
</Dialog.Root>
```

## Parts

- `Dialog.Root`, `Dialog.Trigger`, `Dialog.Portal`, `Dialog.Backdrop`, `Dialog.Viewport`, `Dialog.Popup`, `Dialog.Title`, `Dialog.Description`, `Dialog.Close`, `Dialog.Handle` / `Dialog.createHandle<Payload>()`.
