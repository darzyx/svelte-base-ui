# Menu

A list of actions in a dropdown, enhanced with keyboard navigation, submenus, checkbox/radio items, and live filtering.

## Usage

```svelte
<script lang="ts">
  import { Menu } from 'svelte-base-ui/menu';

  let open = $state(false);
</script>

<Menu.Root bind:open>
  <Menu.Trigger>Actions</Menu.Trigger>
  <Menu.Portal>
    <Menu.Positioner sideOffset={6}>
      <Menu.Popup>
        <Menu.Item onclick={() => console.log('Copy')}>Copy</Menu.Item>
        <Menu.Item onclick={() => console.log('Paste')}>Paste</Menu.Item>
        <Menu.Separator />
        <Menu.SubmenuRoot>
          <Menu.SubmenuTrigger>More…</Menu.SubmenuTrigger>
          <Menu.Portal>
            <Menu.Positioner>
              <Menu.Popup>
                <Menu.Item>Export</Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.SubmenuRoot>
      </Menu.Popup>
    </Menu.Positioner>
  </Menu.Portal>
</Menu.Root>
```

## Parts

- `Menu.Root` / `Menu.SubmenuRoot`
- `Menu.Trigger` / `Menu.SubmenuTrigger`
- `Menu.Portal` / `Menu.Backdrop` / `Menu.Positioner` / `Menu.Popup` / `Menu.Arrow` / `Menu.Viewport`
- `Menu.Item` / `Menu.LinkItem`
- `Menu.Group` / `Menu.GroupLabel` / `Menu.Separator`
- `Menu.CheckboxItem` / `Menu.CheckboxItemIndicator`
- `Menu.RadioGroup` / `Menu.RadioItem` / `Menu.RadioItemIndicator`
- `Menu.FilterProvider` / `Menu.Input` / `Menu.List` / `Menu.Clear` / `Menu.Empty` / `Menu.useFilter`
- `Menu.Handle` / `Menu.createHandle`
