<script lang="ts">
  import { NavigationMenu } from '../index.js';

  let {
    scenario = 'arrow-missing-positioner',
    keepMounted = false,
    keepMountedPortal = false,
    closeOnClick = false,
    active = false,
    showFirst = true,
    onKeyDown,
  }: {
    scenario?:
      | 'arrow-missing-positioner'
      | 'icon-missing-item'
      | 'list-missing-root'
      | 'positioner-missing-portal'
      | 'positioner-basic'
      | 'content-keep-mounted'
      | 'content-switch-keep-mounted'
      | 'link-close-on-click'
      | 'link-active'
      | 'link-blur-null'
      | 'list-vertical-keys'
      | 'list-item-removal';
    keepMounted?: boolean;
    keepMountedPortal?: boolean;
    closeOnClick?: boolean;
    active?: boolean;
    showFirst?: boolean;
    onKeyDown?: (event: KeyboardEvent) => void;
  } = $props();
</script>

{#if scenario === 'arrow-missing-positioner'}
  <NavigationMenu.Root>
    <NavigationMenu.Arrow />
  </NavigationMenu.Root>
{:else if scenario === 'icon-missing-item'}
  <NavigationMenu.Root>
    <NavigationMenu.Icon />
  </NavigationMenu.Root>
{:else if scenario === 'list-missing-root'}
  <NavigationMenu.List />
{:else if scenario === 'positioner-missing-portal'}
  <NavigationMenu.Root value="test">
    <NavigationMenu.Positioner />
  </NavigationMenu.Root>
{:else if scenario === 'positioner-basic'}
  <NavigationMenu.Root value="test">
    <NavigationMenu.Portal>
      <NavigationMenu.Positioner />
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
{:else if scenario === 'content-keep-mounted'}
  <NavigationMenu.Root>
    <NavigationMenu.List>
      <NavigationMenu.Item value="item-1">
        <NavigationMenu.Trigger>Item 1</NavigationMenu.Trigger>
        <NavigationMenu.Content {keepMounted} data-testid="content-1">
          <NavigationMenu.Link href="#link-1">Link 1</NavigationMenu.Link>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <NavigationMenu.Portal keepMounted={keepMountedPortal}>
      <NavigationMenu.Positioner>
        <NavigationMenu.Popup>
          <NavigationMenu.Viewport data-testid="viewport" />
        </NavigationMenu.Popup>
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
{:else if scenario === 'content-switch-keep-mounted'}
  <NavigationMenu.Root>
    <NavigationMenu.List data-testid="list">
      <NavigationMenu.Item value="item-1">
        <NavigationMenu.Trigger>Item 1</NavigationMenu.Trigger>
        <NavigationMenu.Content keepMounted data-testid="content-1">
          <NavigationMenu.Link href="#link-1">Link 1</NavigationMenu.Link>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
      <NavigationMenu.Item value="item-2">
        <NavigationMenu.Trigger>Item 2</NavigationMenu.Trigger>
        <NavigationMenu.Content keepMounted data-testid="content-2">
          <NavigationMenu.Link href="#link-2">Link 2</NavigationMenu.Link>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <NavigationMenu.Portal>
      <NavigationMenu.Positioner>
        <NavigationMenu.Popup>
          <NavigationMenu.Viewport data-testid="viewport" />
        </NavigationMenu.Popup>
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
{:else if scenario === 'link-close-on-click'}
  <NavigationMenu.Root>
    <NavigationMenu.List>
      <NavigationMenu.Item value="item-1">
        <NavigationMenu.Trigger data-testid="trigger-1">Item 1</NavigationMenu.Trigger>
        <NavigationMenu.Content data-testid="popup-1">
          <NavigationMenu.Link href="#link-1" {closeOnClick}>Link 1</NavigationMenu.Link>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <NavigationMenu.Portal>
      <NavigationMenu.Positioner>
        <NavigationMenu.Popup>
          <NavigationMenu.Viewport />
        </NavigationMenu.Popup>
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
{:else if scenario === 'link-active'}
  <NavigationMenu.Root>
    <NavigationMenu.List>
      <NavigationMenu.Item>
        <NavigationMenu.Link href="#" {active}>
          {active ? 'active' : 'inactive'}
        </NavigationMenu.Link>
      </NavigationMenu.Item>
    </NavigationMenu.List>
  </NavigationMenu.Root>
{:else if scenario === 'link-blur-null'}
  <NavigationMenu.Root>
    <NavigationMenu.List>
      <NavigationMenu.Item value="item-1">
        <NavigationMenu.Trigger>Item 1</NavigationMenu.Trigger>
        <NavigationMenu.Content>
          <NavigationMenu.Link href="#link-1">Link 1</NavigationMenu.Link>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <NavigationMenu.Portal>
      <NavigationMenu.Positioner>
        <NavigationMenu.Popup>
          <NavigationMenu.Viewport />
        </NavigationMenu.Popup>
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
{:else if scenario === 'list-vertical-keys'}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div onkeydown={onKeyDown}>
    <NavigationMenu.Root orientation="vertical">
      <NavigationMenu.List data-testid="list">
        <NavigationMenu.Item>
          <NavigationMenu.Trigger>Item</NavigationMenu.Trigger>
        </NavigationMenu.Item>
      </NavigationMenu.List>
    </NavigationMenu.Root>
  </div>
{:else if scenario === 'list-item-removal'}
  <NavigationMenu.Root>
    <NavigationMenu.List>
      {#if showFirst}
        <NavigationMenu.Item>
          <NavigationMenu.Trigger data-testid="first">One</NavigationMenu.Trigger>
        </NavigationMenu.Item>
      {/if}
      <NavigationMenu.Item>
        <NavigationMenu.Trigger data-testid="middle">Two</NavigationMenu.Trigger>
      </NavigationMenu.Item>
      <NavigationMenu.Item>
        <NavigationMenu.Trigger data-testid="last">Three</NavigationMenu.Trigger>
      </NavigationMenu.Item>
    </NavigationMenu.List>
  </NavigationMenu.Root>
{/if}
