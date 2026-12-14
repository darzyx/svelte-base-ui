<script lang="ts">
  import { ContextMenu } from '../index.js';
  import type { BaseUIEvent } from '../../types/index.js';
  import type { ContextMenuRootChangeEventDetails } from '../types.js';

  interface Props {
    scenario:
      | 'basic'
      | 'default-open'
      | 'positioner-testid'
      | 'submenu'
      | 'unmount-trigger'
      | 'disabled'
      | 'backdrops'
      | 'portal-inside-trigger'
      | 'prevent-handler'
      | 'nested';
    onOpenChange?: (open: boolean, details: ContextMenuRootChangeEventDetails) => void;
    showTrigger?: boolean;
  }

  let { scenario, onOpenChange = undefined, showTrigger = true }: Props = $props();
  let portalContainer = $state.raw<HTMLDivElement | null>(null);
</script>

{#if scenario === 'basic'}
  <ContextMenu.Root {onOpenChange}>
    <ContextMenu.Trigger data-testid="trigger">Right click me</ContextMenu.Trigger>
    <ContextMenu.Portal>
      <ContextMenu.Positioner>
        <ContextMenu.Popup />
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  </ContextMenu.Root>
{:else if scenario === 'default-open'}
  <ContextMenu.Root defaultOpen {onOpenChange}>
    <ContextMenu.Trigger data-testid="trigger">Right click me</ContextMenu.Trigger>
    <ContextMenu.Portal>
      <ContextMenu.Positioner>
        <ContextMenu.Popup />
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  </ContextMenu.Root>
{:else if scenario === 'positioner-testid'}
  <ContextMenu.Root {onOpenChange}>
    <ContextMenu.Trigger data-testid="trigger">Right click me</ContextMenu.Trigger>
    <ContextMenu.Portal>
      <ContextMenu.Positioner data-testid="positioner">
        <ContextMenu.Popup />
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  </ContextMenu.Root>
{:else if scenario === 'submenu'}
  <ContextMenu.Root {onOpenChange}>
    <ContextMenu.Trigger data-testid="trigger">Right click me</ContextMenu.Trigger>
    <ContextMenu.Portal>
      <ContextMenu.Positioner>
        <ContextMenu.Popup>
          <ContextMenu.SubmenuRoot defaultOpen>
            <ContextMenu.SubmenuTrigger>More</ContextMenu.SubmenuTrigger>
            <ContextMenu.Portal>
              <ContextMenu.Positioner>
                <ContextMenu.Popup data-testid="submenu-popup" />
              </ContextMenu.Positioner>
            </ContextMenu.Portal>
          </ContextMenu.SubmenuRoot>
        </ContextMenu.Popup>
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  </ContextMenu.Root>
{:else if scenario === 'unmount-trigger'}
  <ContextMenu.Root {onOpenChange}>
    {#if showTrigger}
      <ContextMenu.Trigger data-testid="trigger">Right click me</ContextMenu.Trigger>
    {/if}
    <ContextMenu.Portal>
      <ContextMenu.Positioner>
        <ContextMenu.Popup />
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  </ContextMenu.Root>
{:else if scenario === 'disabled'}
  <ContextMenu.Root disabled {onOpenChange}>
    <ContextMenu.Trigger data-testid="trigger">Right click me</ContextMenu.Trigger>
    <ContextMenu.Portal>
      <ContextMenu.Positioner>
        <ContextMenu.Popup data-testid="popup" />
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  </ContextMenu.Root>
{:else if scenario === 'backdrops'}
  <ContextMenu.Root defaultOpen>
    <ContextMenu.Trigger>Right click me</ContextMenu.Trigger>
    <ContextMenu.Portal>
      <ContextMenu.Backdrop data-testid="backdrop" />
      <ContextMenu.Positioner>
        <ContextMenu.Popup />
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  </ContextMenu.Root>
{:else if scenario === 'portal-inside-trigger'}
  <ContextMenu.Root defaultOpen>
    <ContextMenu.Trigger>
      Right click me
      <div bind:this={portalContainer}></div>
    </ContextMenu.Trigger>
    <ContextMenu.Portal container={portalContainer ?? undefined}>
      <ContextMenu.Positioner>
        <ContextMenu.Popup data-testid="popup" />
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  </ContextMenu.Root>
{:else if scenario === 'prevent-handler'}
  <ContextMenu.Root>
    <ContextMenu.Trigger
      data-testid="trigger"
      oncontextmenu={(event: BaseUIEvent<MouseEvent>) => event.preventBaseUIHandler()}
    >
      Right click me
    </ContextMenu.Trigger>
  </ContextMenu.Root>
{:else if scenario === 'nested'}
  <ContextMenu.Root>
    <ContextMenu.Trigger data-testid="outer-trigger">
      outer
      <ContextMenu.Root>
        <ContextMenu.Trigger>inner</ContextMenu.Trigger>
        <ContextMenu.Portal>
          <ContextMenu.Positioner>
            <ContextMenu.Popup data-testid="inner-menu" />
          </ContextMenu.Positioner>
        </ContextMenu.Portal>
      </ContextMenu.Root>
    </ContextMenu.Trigger>
    <ContextMenu.Portal>
      <ContextMenu.Positioner>
        <ContextMenu.Popup data-testid="outer-menu" />
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  </ContextMenu.Root>
{/if}
