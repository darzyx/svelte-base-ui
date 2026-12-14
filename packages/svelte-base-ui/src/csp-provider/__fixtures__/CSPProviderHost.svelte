<script lang="ts">
  import { CSPProvider } from '../index.js';
  import { ScrollArea } from '../../scroll-area/index.js';
  import { Select } from '../../select/index.js';

  let {
    scenario,
    nonce,
    disableStyleElements = false,
  }: {
    scenario: 'scroll-area' | 'select' | 'scroll-area-default';
    nonce?: string;
    disableStyleElements?: boolean;
  } = $props();
</script>

{#if scenario === 'scroll-area'}
  <CSPProvider {nonce} {disableStyleElements}>
    <ScrollArea.Root>
      <ScrollArea.Viewport />
    </ScrollArea.Root>
  </CSPProvider>
{:else if scenario === 'select'}
  <CSPProvider {nonce} {disableStyleElements}>
    <Select.Root defaultOpen>
      <Select.Trigger>
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="a">a</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </CSPProvider>
{:else}
  <ScrollArea.Root>
    <ScrollArea.Viewport />
  </ScrollArea.Root>
{/if}
