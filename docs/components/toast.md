# Toast

Accessible toast notifications with stacking, auto-dismiss timers that pause on hover/focus/blur, swipe-to-dismiss gestures, promise updates, F6 keyboard focus jump, and optional anchored positioning.

## Import

```ts
import { Toast, useToastManager, createToastManager } from 'svelte-base-ui/toast';
```

## Anatomy

```svelte
<Toast.Provider timeout={5000} limit={3}>
  <Toast.Portal>
    <Toast.Viewport>
      {#each manager.toasts as toast (toast.id)}
        <Toast.Root {toast}>
          <Toast.Content>
            <Toast.Title />
            <Toast.Description />
            <Toast.Action />
            <Toast.Close>Dismiss</Toast.Close>
          </Toast.Content>
        </Toast.Root>
      {/each}
    </Toast.Viewport>
  </Toast.Portal>
</Toast.Provider>
```

> Note: `useToastManager()` returns a reactive getter object; access `manager.toasts` without destructuring.

## Parts & Utilities

- `Toast.Provider`, `Toast.Portal`, `Toast.Viewport`, `Toast.Root`, `Toast.Content`, `Toast.Title`, `Toast.Description`, `Toast.Close`, `Toast.Action`, `Toast.Positioner`, `Toast.Arrow`, `useToastManager`, `createToastManager`.
