<script lang="ts">
  import { Tooltip } from '../../index.js';
  import type { TooltipHandle } from '../../store/TooltipHandle.js';
  import type { TooltipRootChangeEventDetails } from '../../types.js';

  interface Props {
    scenario:
      | 'bystander'
      | 'track-cursor-inactive-press'
      | 'default-open-trigger-after-root'
      | 'contained-custom-id-handoff'
      | 'contained-unmount-active'
      | 'detached-focus-disabled'
      | 'detached-unmount-active'
      | 'detached-hover-disabled'
      | 'detached-hover-rendered-disabled-button';
    handle?: TooltipHandle<any>;
    onBystanderState?: (open: boolean) => void;
    onOpenChange?: (open: boolean, details: TooltipRootChangeEventDetails) => void;
    showFirstTrigger?: boolean;
  }

  let {
    scenario,
    handle: handleProp,
    onBystanderState,
    onOpenChange,
    showFirstTrigger = true,
  }: Props = $props();

  const localHandle = Tooltip.createHandle<number>();
  const activeHandle = $derived(handleProp ?? localHandle);
</script>

{#if scenario === 'bystander'}
  <div>
    <Tooltip.Trigger handle={activeHandle} id="trigger-1" delay={0} closeDelay={0}>
      Trigger 1
    </Tooltip.Trigger>
    <Tooltip.Trigger handle={activeHandle} id="trigger-2" delay={0} closeDelay={0}>
      Trigger 2
    </Tooltip.Trigger>
    <Tooltip.Trigger
      handle={activeHandle}
      id="trigger-3"
      class={(state) => {
        onBystanderState?.(state.open);
        return '';
      }}
    >
      Trigger 3
    </Tooltip.Trigger>
    <Tooltip.Root handle={activeHandle}>
      <Tooltip.Portal>
        <Tooltip.Positioner>
          <Tooltip.Popup data-testid="popup">Content</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  </div>
{:else if scenario === 'track-cursor-inactive-press'}
  <div>
    <Tooltip.Trigger handle={activeHandle} id="trigger-1">Trigger 1</Tooltip.Trigger>
    <Tooltip.Trigger handle={activeHandle} id="trigger-2">Trigger 2</Tooltip.Trigger>
    <Tooltip.Root handle={activeHandle} trackCursorAxis="both">
      <Tooltip.Portal>
        <Tooltip.Positioner>
          <Tooltip.Popup data-testid="popup">Content</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  </div>
{:else if scenario === 'default-open-trigger-after-root'}
  <Tooltip.Root handle={activeHandle} defaultOpen defaultTriggerId="trigger" {onOpenChange}>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup data-testid="default-open-content">Content</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
  <Tooltip.Trigger handle={activeHandle} id="trigger">Trigger</Tooltip.Trigger>
{:else if scenario === 'contained-custom-id-handoff'}
  <Tooltip.Root>
    {#snippet children({ payload })}
      <Tooltip.Trigger payload={1} delay={0} closeDelay={0} style="pointer-events: none;">
        Trigger 1
      </Tooltip.Trigger>
      <Tooltip.Trigger payload={2} delay={0} closeDelay={0} style="pointer-events: none;">
        {#snippet render(props)}
          <button {...props} id="custom-button" type="button">Trigger 2</button>
        {/snippet}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner>
          <Tooltip.Popup>
            <span data-testid="content">{payload}</span>
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    {/snippet}
  </Tooltip.Root>
{:else if scenario === 'contained-unmount-active'}
  <div style="padding: 50px;">
    <Tooltip.Root defaultOpen defaultTriggerId="trigger-1" {onOpenChange}>
      {#snippet children({ payload })}
        <div style="display: flex; gap: 120px;">
          {#if showFirstTrigger}
            <Tooltip.Trigger id="trigger-1" payload={1} delay={0}>Trigger 1</Tooltip.Trigger>
          {/if}
          <Tooltip.Trigger id="trigger-2" payload={2} delay={0}>Trigger 2</Tooltip.Trigger>
        </div>
        <Tooltip.Portal>
          <Tooltip.Positioner side="bottom" align="start">
            <Tooltip.Popup>
              <span data-testid="content">{payload}</span>
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      {/snippet}
    </Tooltip.Root>
  </div>
{:else if scenario === 'detached-focus-disabled'}
  <div>
    <Tooltip.Trigger handle={activeHandle} payload={1}>Trigger 1</Tooltip.Trigger>
    <Tooltip.Trigger handle={activeHandle} payload={2} disabled>Trigger 2</Tooltip.Trigger>
    <Tooltip.Root handle={activeHandle}>
      {#snippet children({ payload })}
        <Tooltip.Portal>
          <Tooltip.Positioner>
            <Tooltip.Popup>
              <span data-testid="content">{payload}</span>
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      {/snippet}
    </Tooltip.Root>
  </div>
{:else if scenario === 'detached-unmount-active'}
  <div style="padding: 50px;">
    <div style="display: flex; gap: 120px;">
      {#if showFirstTrigger}
        <Tooltip.Trigger handle={activeHandle} id="trigger-1" payload={1} delay={0}>
          Trigger 1
        </Tooltip.Trigger>
      {/if}
      <Tooltip.Trigger handle={activeHandle} id="trigger-2" payload={2} delay={0}>
        Trigger 2
      </Tooltip.Trigger>
    </div>
    <Tooltip.Root handle={activeHandle} defaultOpen defaultTriggerId="trigger-1">
      {#snippet children({ payload })}
        <Tooltip.Portal>
          <Tooltip.Positioner side="bottom" align="start">
            <Tooltip.Popup>
              <span data-testid="content">{payload}</span>
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      {/snippet}
    </Tooltip.Root>
  </div>
{:else if scenario === 'detached-hover-disabled'}
  <div>
    <Tooltip.Trigger handle={activeHandle} payload={1} delay={0} style="pointer-events: none;">
      Trigger 1
    </Tooltip.Trigger>
    <Tooltip.Trigger
      handle={activeHandle}
      payload={2}
      disabled
      style="pointer-events: none;"
    >
      Trigger 2
    </Tooltip.Trigger>
    <Tooltip.Root handle={activeHandle}>
      {#snippet children({ payload })}
        <Tooltip.Portal>
          <Tooltip.Positioner>
            <Tooltip.Popup>
              <span data-testid="content">{payload}</span>
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      {/snippet}
    </Tooltip.Root>
  </div>
{:else if scenario === 'detached-hover-rendered-disabled-button'}
  <div>
    <Tooltip.Trigger handle={activeHandle} payload={1} delay={0} style="pointer-events: none;">
      Trigger 1
    </Tooltip.Trigger>
    <Tooltip.Trigger handle={activeHandle} payload={2} delay={0} style="pointer-events: none;">
      {#snippet render(props)}
        <button {...props} type="button" disabled>Trigger 2</button>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Root handle={activeHandle}>
      {#snippet children({ payload })}
        <Tooltip.Portal>
          <Tooltip.Positioner>
            <Tooltip.Popup>
              <span data-testid="content">{payload}</span>
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      {/snippet}
    </Tooltip.Root>
  </div>
{/if}
