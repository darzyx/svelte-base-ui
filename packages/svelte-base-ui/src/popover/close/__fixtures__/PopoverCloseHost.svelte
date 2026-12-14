<script lang="ts">
  import { Popover } from '../../index.js';
  import { Tooltip } from '../../../tooltip/index.js';
  import type { PopoverRootChangeEventDetails } from '../../types.js';

  let {
    scenario = 'basic',
    modal = true,
    triggerId = 'trigger-1',
    onOpenChange,
  }: {
    scenario?:
      | 'closed'
      | 'basic'
      | 'tooltip-close'
      | 'repoint-trigger-id'
      | 'never-mounted-trigger'
      | 'modal-with-close'
      | 'modal-without-close';
    modal?: boolean | 'trap-focus';
    triggerId?: string | null;
    onOpenChange?: (open: boolean, details: PopoverRootChangeEventDetails) => void;
  } = $props();
</script>

{#if scenario === 'closed'}
  <Popover.Root>
    <Popover.Close aria-label="Close popover" />
  </Popover.Root>
{:else if scenario === 'basic'}
  <Popover.Root defaultOpen>
    <Popover.Trigger>Trigger</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>
          Content
          <Popover.Close data-testid="close" />
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'tooltip-close'}
  <Popover.Root defaultOpen {onOpenChange}>
    <Popover.Trigger id="trigger-1">Trigger</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>
          Content
          <Popover.Close data-testid="close">
            {#snippet render(popoverCloseProps)}
              <Tooltip.Root>
                <Tooltip.Trigger {...popoverCloseProps}>Close</Tooltip.Trigger>
                <Tooltip.Portal>
                  <Tooltip.Positioner>
                    <Tooltip.Popup>Tooltip</Tooltip.Popup>
                  </Tooltip.Positioner>
                </Tooltip.Portal>
              </Tooltip.Root>
            {/snippet}
          </Popover.Close>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'repoint-trigger-id'}
  <Popover.Root open {triggerId} {onOpenChange}>
    <Popover.Trigger id="trigger-1">Trigger</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>
          Content
          <Popover.Close data-testid="close" />
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'never-mounted-trigger'}
  <Popover.Root defaultOpen defaultTriggerId="never-mounted" {onOpenChange}>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>
          Content
          <Popover.Close data-testid="close" />
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'modal-with-close'}
  <div>
    <button data-testid="outside">Outside</button>
    <Popover.Root defaultOpen {modal}>
      <Popover.Trigger>Trigger</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup>
            <Popover.Close aria-label="Close popover" />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  </div>
{:else if scenario === 'modal-without-close'}
  <div>
    <button data-testid="outside">Outside</button>
    <Popover.Root defaultOpen modal>
      <Popover.Trigger>Trigger</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup>Content</Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  </div>
{/if}
