<script lang="ts">
  import { Tooltip } from '../../index.js';
  import type { TooltipHandle } from '../../store/TooltipHandle.js';

  interface Props {
    scenario: 'shared-group' | 'grouped-names' | 'unmount-active-trigger' | 'dynamic-timeout';
    reopen?: boolean;
    names?: string[];
    showFirst?: boolean;
    timeout?: number;
    handle?: TooltipHandle<unknown>;
  }

  let {
    scenario,
    reopen = false,
    names = ['One', 'Two'],
    showFirst = true,
    timeout = 400,
    handle,
  }: Props = $props();
</script>

{#if scenario === 'shared-group' && handle}
  {#if reopen}
    <Tooltip.Provider timeout={30000}>
      <Tooltip.Trigger {handle}>First</Tooltip.Trigger>
      <Tooltip.Root>
        <Tooltip.Trigger delay={0}>Other</Tooltip.Trigger>
      </Tooltip.Root>
    </Tooltip.Provider>
  {:else}
    <Tooltip.Trigger {handle}>First</Tooltip.Trigger>
    <Tooltip.Root>
      <Tooltip.Trigger delay={0}>Other</Tooltip.Trigger>
    </Tooltip.Root>
  {/if}
  <Tooltip.Provider>
    <Tooltip.Trigger {handle}>Second</Tooltip.Trigger>
  </Tooltip.Provider>
  <Tooltip.Root {handle} />
{:else if scenario === 'grouped-names'}
  <Tooltip.Provider delay={100} {timeout}>
    {#each names as name (name)}
      <Tooltip.Root>
        <Tooltip.Trigger>{name}</Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Positioner>
            <Tooltip.Popup data-testid={`popup-${name}`}>{`Content ${name}`}</Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>
    {/each}
  </Tooltip.Provider>
{:else if scenario === 'unmount-active-trigger'}
  <Tooltip.Provider delay={100} timeout={400}>
    <Tooltip.Root>
      {#if showFirst}
        <Tooltip.Trigger>One</Tooltip.Trigger>
      {/if}
    </Tooltip.Root>
    <Tooltip.Root>
      <Tooltip.Trigger>Two</Tooltip.Trigger>
    </Tooltip.Root>
  </Tooltip.Provider>
{:else if scenario === 'dynamic-timeout'}
  <Tooltip.Provider delay={100} {timeout}>
    <Tooltip.Root>
      <Tooltip.Trigger>One</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner>
          <Tooltip.Popup>Content One</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
    <Tooltip.Root>
      <Tooltip.Trigger>Two</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner>
          <Tooltip.Popup>Content Two</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  </Tooltip.Provider>
{/if}
