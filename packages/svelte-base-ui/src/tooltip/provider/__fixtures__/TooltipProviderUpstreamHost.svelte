<script lang="ts">
  import { Tooltip } from '../../index.js';

  interface Props {
    mode?: 'single' | 'two';
    delay?: number | undefined;
    closeDelay?: number | undefined;
    timeout?: number | undefined;
    triggerDelay?: number | undefined;
  }

  let { mode = 'single', delay, closeDelay, timeout, triggerDelay }: Props = $props();
</script>

{#if mode === 'single'}
  <Tooltip.Provider {delay} {closeDelay} {timeout}>
    <Tooltip.Root>
      <Tooltip.Trigger delay={triggerDelay} />
      <Tooltip.Portal>
        <Tooltip.Positioner>
          <Tooltip.Popup>Content</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  </Tooltip.Provider>
{:else}
  <Tooltip.Provider {delay} {closeDelay} {timeout}>
    {#each ['One', 'Two'] as name (name)}
      <Tooltip.Root>
        <Tooltip.Trigger delay={triggerDelay}>{name}</Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Positioner>
            <Tooltip.Popup>{`Content ${name}`}</Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>
    {/each}
  </Tooltip.Provider>
{/if}
