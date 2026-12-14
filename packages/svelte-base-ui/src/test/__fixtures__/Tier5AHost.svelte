<script lang="ts">
  import { Menu } from '../../menu/index.js';
  import { Menubar } from '../../menubar/index.js';
  import { ContextMenu } from '../../context-menu/index.js';
  import { NavigationMenu } from '../../navigation-menu/index.js';

  let {
    mode = 'menu',
    onSelect,
  }: {
    mode?: 'menu' | 'menu-filter' | 'menubar' | 'context-menu' | 'navigation-menu';
    onSelect?: (name: string) => void;
  } = $props();

  let menuOpen = $state(false);
  let checked = $state(false);
  let radioValue = $state('left');
  let navValue = $state<string | null>(null);
</script>

{#if mode === 'menu'}
  <Menu.Root bind:open={menuOpen}>
    <Menu.Trigger data-testid="menu-trigger">Actions</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner sideOffset={4}>
        <Menu.Popup data-testid="menu-popup">
          <Menu.Group>
            <Menu.GroupLabel>Edit</Menu.GroupLabel>
            <Menu.Item data-testid="item-copy" onclick={() => onSelect?.('copy')}>Copy</Menu.Item>
            <Menu.Item data-testid="item-disabled" disabled onclick={() => onSelect?.('disabled')}>
              Disabled
            </Menu.Item>
            <Menu.Item data-testid="item-paste" onclick={() => onSelect?.('paste')}>
              Paste
            </Menu.Item>
          </Menu.Group>
          <Menu.Separator />
          <Menu.CheckboxItem data-testid="item-checkbox" bind:checked>
            <Menu.CheckboxItemIndicator data-testid="checkbox-ind">✓</Menu.CheckboxItemIndicator>
            Show Toolbar
          </Menu.CheckboxItem>
          <Menu.RadioGroup bind:value={radioValue}>
            <Menu.RadioItem data-testid="radio-left" value="left">
              <Menu.RadioItemIndicator>●</Menu.RadioItemIndicator>
              Left
            </Menu.RadioItem>
            <Menu.RadioItem data-testid="radio-right" value="right">
              <Menu.RadioItemIndicator>●</Menu.RadioItemIndicator>
              Right
            </Menu.RadioItem>
          </Menu.RadioGroup>
          <Menu.SubmenuRoot>
            <Menu.SubmenuTrigger data-testid="submenu-trigger">More</Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup data-testid="submenu-popup">
                  <Menu.Item data-testid="submenu-item" onclick={() => onSelect?.('export')}>
                    Export
                  </Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  <span data-testid="checked-state">{String(checked)}</span>
  <span data-testid="radio-state">{radioValue}</span>
{:else if mode === 'menu-filter'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Filter Menu</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input data-testid="filter-input" placeholder="Search..." />
            <Menu.Clear data-testid="filter-clear">Clear</Menu.Clear>
            <Menu.List>
              <Menu.Item data-testid="filter-apple">Apple</Menu.Item>
              <Menu.Item data-testid="filter-banana">Banana</Menu.Item>
              <Menu.Item data-testid="filter-cherry">Cherry</Menu.Item>
            </Menu.List>
            <Menu.Empty data-testid="filter-empty">No matches</Menu.Empty>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if mode === 'menubar'}
  <Menubar data-testid="menubar">
    <Menu.Root>
      <Menu.Trigger data-testid="mb-file">File</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup data-testid="mb-file-popup">
            <Menu.Item onclick={() => onSelect?.('new')}>New</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
    <Menu.Root>
      <Menu.Trigger data-testid="mb-edit">Edit</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup data-testid="mb-edit-popup">
            <Menu.Item onclick={() => onSelect?.('undo')}>Undo</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menubar>
{:else if mode === 'context-menu'}
  <ContextMenu.Root>
    <ContextMenu.Trigger data-testid="ctx-trigger">Right click area</ContextMenu.Trigger>
    <ContextMenu.Portal>
      <ContextMenu.Positioner>
        <ContextMenu.Popup data-testid="ctx-popup">
          <ContextMenu.Item data-testid="ctx-cut" onclick={() => onSelect?.('cut')}>
            Cut
          </ContextMenu.Item>
          <ContextMenu.Item data-testid="ctx-copy" onclick={() => onSelect?.('copy')}>
            Copy
          </ContextMenu.Item>
        </ContextMenu.Popup>
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  </ContextMenu.Root>
{:else if mode === 'navigation-menu'}
  <NavigationMenu.Root bind:value={navValue}>
    <NavigationMenu.List style="display: flex; gap: 16px; list-style: none; padding: 0;">
      <NavigationMenu.Item value="overview">
        <NavigationMenu.Trigger data-testid="nav-overview">
          Overview <NavigationMenu.Icon />
        </NavigationMenu.Trigger>
        <NavigationMenu.Content data-testid="nav-content-overview">
          <NavigationMenu.Link data-testid="nav-link-docs" href="#docs" closeOnClick>
            Docs
          </NavigationMenu.Link>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
      <NavigationMenu.Item value="handbook">
        <NavigationMenu.Trigger data-testid="nav-handbook">Handbook</NavigationMenu.Trigger>
        <NavigationMenu.Content data-testid="nav-content-handbook">
          <NavigationMenu.Link href="#styling" active>Styling</NavigationMenu.Link>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>

    <NavigationMenu.Portal>
      <NavigationMenu.Positioner>
        <NavigationMenu.Popup data-testid="nav-popup">
          <NavigationMenu.Viewport data-testid="nav-viewport" />
        </NavigationMenu.Popup>
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
  <span data-testid="nav-value">{navValue ?? 'none'}</span>
{/if}
