<script lang="ts">
  import { Menu, createMenuHandle } from '../index.js';
  import type { Orientation } from '../../types/index.js';

  let {
    scenario = 'plain',
    orientation = 'vertical',
    listId,
    secondId = 'old-id',
    defaultOpen = true,
    autoHighlight = false,
    loopFocus = true,
    onItemClick,
  }: {
    scenario?: string;
    orientation?: Orientation;
    listId?: string | undefined;
    secondId?: string;
    defaultOpen?: boolean;
    autoHighlight?: boolean | 'always';
    loopFocus?: boolean;
    onItemClick?: () => void;
  } = $props();

  const handle = createMenuHandle();
</script>

{#if scenario === 'plain'}
  <Menu.Root {orientation} {loopFocus}>
    <Menu.Trigger>Actions</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup data-testid="popup">
          <div>Header</div>
          <Menu.List data-testid="list" id={listId}>
            <Menu.Item data-testid="item-1">Rename</Menu.Item>
            <Menu.Item data-testid="item-2">Duplicate</Menu.Item>
            <Menu.Item data-testid="item-3">Delete</Menu.Item>
          </Menu.List>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'two-triggers'}
  <Menu.Trigger {handle}>First</Menu.Trigger>
  <Menu.Trigger {handle}>Second</Menu.Trigger>
  <Menu.Root {handle}>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.List data-testid="list">
            <Menu.Item>Rename</Menu.Item>
          </Menu.List>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'filter-basic'}
  <Menu.FilterProvider {autoHighlight}>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List data-testid="list">
              <Menu.Item>Rename</Menu.Item>
              <Menu.Item onclick={onItemClick}>Delete</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'filter-fruit'}
  <Menu.FilterProvider>
    <Menu.Root defaultOpen>
      <Menu.Trigger>Fruit</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter fruit" />
            <Menu.List data-testid="list">
              <Menu.Item onclick={onItemClick}>Apple</Menu.Item>
              <Menu.Item>Banana</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'filter-semantics'}
  <Menu.FilterProvider autoHighlight="always">
    <Menu.Root defaultOpen {orientation}>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item id="first-item">First</Menu.Item>
              <Menu.Item id={secondId}>Second</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else if scenario === 'filter-horizontal'}
  <Menu.FilterProvider>
    <Menu.Root {defaultOpen} orientation="horizontal">
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Input aria-label="Filter actions" />
            <Menu.List>
              <Menu.Item id="alpha">Alpha</Menu.Item>
              <Menu.Item id="apple">Apple</Menu.Item>
              <Menu.Item id="beta">Beta</Menu.Item>
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{/if}
