# Menubar

A horizontal or vertical menu bar that coordinates multiple `Menu.Root` dropdowns with keyboard navigation and hover-switching when a menu is open.

## Import

```ts
import { Menubar } from 'svelte-base-ui/menubar';
import { Menu } from 'svelte-base-ui/menu';
```

## Anatomy

```svelte
<Menubar>
  <Menu.Root>
    <Menu.Trigger>File</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>New</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
</Menubar>
```
