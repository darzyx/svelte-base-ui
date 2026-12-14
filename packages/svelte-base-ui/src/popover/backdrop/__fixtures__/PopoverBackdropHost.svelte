<script lang="ts">
  import { Popover } from '../../index.js';
  import type { PopoverBackdropState } from '../../types.js';

  let {
    scenario = 'hover',
    controlled = false,
    onStatus,
  }: {
    scenario?: 'initial-open' | 'hover' | 'click';
    controlled?: boolean;
    onStatus?: (status: PopoverBackdropState['transitionStatus']) => void;
  } = $props();

  let recordedStatus: PopoverBackdropState['transitionStatus'] | symbol = Symbol('init');
  function record(state: PopoverBackdropState) {
    if (state.transitionStatus !== recordedStatus) {
      recordedStatus = state.transitionStatus;
      onStatus?.(state.transitionStatus);
    }
    return '';
  }
</script>

{#if scenario === 'initial-open'}
  <Popover.Root open={controlled ? true : undefined} defaultOpen={!controlled}>
    <Popover.Backdrop>
      {#snippet render(props, state)}
        <div {...props} data-recorded={record(state)}></div>
      {/snippet}
    </Popover.Backdrop>
  </Popover.Root>
{:else if scenario === 'hover'}
  <Popover.Root>
    <Popover.Trigger delay={0} openOnHover>Open</Popover.Trigger>
    <Popover.Portal>
      <Popover.Backdrop data-testid="backdrop" />
      <Popover.Positioner>
        <Popover.Popup />
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else}
  <Popover.Root>
    <Popover.Trigger openOnHover>Open</Popover.Trigger>
    <Popover.Portal>
      <Popover.Backdrop data-testid="backdrop" />
      <Popover.Positioner>
        <Popover.Popup />
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{/if}
