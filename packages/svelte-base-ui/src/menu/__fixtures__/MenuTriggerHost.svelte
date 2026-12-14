<script lang="ts">
  import { Popover } from '../../popover/index.js';
  import { Menu } from '../index.js';
  import type { MenuHandle } from '../store/MenuHandle.js';
  import type { BaseUIEvent } from '../../types/index.js';

  let {
    scenario,
    modal = true,
    disabled = false,
    openOnHover = false,
    delay = 100,
    closeDelay = 0,
    nonNative = false,
    handle,
    vetoClose = false,
    onTriggerMouseDown,
    onTriggerClick,
  }: {
    scenario: string;
    modal?: boolean;
    disabled?: boolean;
    openOnHover?: boolean;
    delay?: number;
    closeDelay?: number;
    nonNative?: boolean;
    handle?: MenuHandle<any>;
    vetoClose?: boolean;
    onTriggerMouseDown?: (event: BaseUIEvent<MouseEvent>) => void;
    onTriggerClick?: (event: BaseUIEvent<MouseEvent>) => void;
  } = $props();

  let controlledOpen = $state(false);
</script>

{#if scenario === 'orphan'}
  <Menu.Trigger />
{:else if scenario === 'tab-backward'}
  <div>
    <button type="button">Before</button>
    <Menu.Root {modal}>
      <Menu.Trigger>Toggle</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Item>Item</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </div>
{:else if scenario === 'basic'}
  <Menu.Root>
    {#if nonNative}
      <Menu.Trigger
        {disabled}
        {openOnHover}
        {delay}
        {closeDelay}
        nativeButton={false}
        onmousedown={onTriggerMouseDown}
        onclick={onTriggerClick}
      >
        {#snippet render(props)}
          <span {...props}>Open</span>
        {/snippet}
      </Menu.Trigger>
    {:else}
      <Menu.Trigger
        {disabled}
        {openOnHover}
        {delay}
        {closeDelay}
        onmousedown={onTriggerMouseDown}
        onclick={onTriggerClick}
      >
        Open
      </Menu.Trigger>
    {/if}
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>1</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'trigger-only'}
  <Menu.Root>
    <Menu.Trigger {disabled} {openOnHover} {delay} {closeDelay} />
  </Menu.Root>
{:else if scenario === 'hover-content'}
  <Menu.Root>
    <Menu.Trigger {openOnHover} {delay} {closeDelay}>Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>Content</Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'hover-bounds'}
  <Menu.Root>
    <Menu.Trigger openOnHover delay={0} style="width: 120px; height: 40px; display: block">
      Open
    </Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup />
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'controlled-veto-close'}
  <Menu.Root
    {handle}
    bind:open={
      () => controlledOpen,
      (nextOpen) => {
        if (nextOpen || !vetoClose) {
          controlledOpen = nextOpen;
        }
      }
    }
  >
    <Menu.Trigger>Actions</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Item</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  <button type="button">Outside</button>
{:else if scenario === 'inside-popover'}
  <Popover.Root open>
    <Popover.Trigger>Open</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>
          <Menu.Root>
            {#if nonNative}
              <Menu.Trigger data-testid="menu-trigger" nativeButton={false}>
                {#snippet render(props)}
                  <span {...props}>Menu</span>
                {/snippet}
              </Menu.Trigger>
            {:else}
              <Menu.Trigger data-testid="menu-trigger" />
            {/if}
          </Menu.Root>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{/if}
