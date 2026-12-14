<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Tooltip } from '../../index.js';
  import { Toolbar } from '../../../toolbar/index.js';

  interface Props {
    mode?: 'wrapper' | 'outside' | 'prevent-unmount' | 'custom-id' | 'toolbar-disabled';
    children?: Snippet;
  }

  let { mode = 'wrapper', children }: Props = $props();
  let open = $state(false);
</script>

{#if mode === 'wrapper'}
  <Tooltip.Root>
    {@render children?.()}
  </Tooltip.Root>
{:else if mode === 'outside'}
  <Tooltip.Trigger>Trigger</Tooltip.Trigger>
{:else if mode === 'prevent-unmount'}
  <Tooltip.Root
    {open}
    onOpenChange={(nextOpen, eventDetails) => {
      if (!nextOpen) {
        eventDetails.preventUnmountOnClose();
      }
      open = nextOpen;
    }}
  >
    <Tooltip.Trigger
      data-testid="trigger"
      delay={0}
      closeDelay={0}
      style="pointer-events: none;"
    >
      Trigger
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup>Content</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if mode === 'custom-id'}
  <Tooltip.Root>
    <Tooltip.Trigger delay={0} closeDelay={0}>
      {#snippet render(props)}
        <button {...props} id="custom-button" data-testid="trigger" type="button">Trigger</button>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup data-testid="popup">Content</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if mode === 'toolbar-disabled'}
  <div style="padding: 80px;">
    <Toolbar.Root>
      <Tooltip.Root>
        <Tooltip.Trigger delay={20}>
          {#snippet render(props)}
            <Toolbar.Button {...props} disabled data-testid="trigger">Push</Toolbar.Button>
          {/snippet}
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Positioner>
            <Tooltip.Popup data-testid="popup">Nothing to push</Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Toolbar.Root>
  </div>
{/if}
