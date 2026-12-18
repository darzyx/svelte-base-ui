<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Select } from '../index.js';

  let {
    mode = 'popup',
    withInput = true,
    defaultValue = '',
    children,
  }: {
    mode?: 'root' | 'positioner' | 'popup' | 'list';
    withInput?: boolean;
    defaultValue?: string;
    children?: Snippet;
  } = $props();
</script>

<Select.FilterProvider {defaultValue}>
  <Select.Root open={mode !== 'root'}>
    {#if mode === 'root'}
      {@render children?.()}
    {:else if mode === 'positioner'}
      <Select.Trigger />
      <Select.Portal>
        <Select.Positioner>
          {@render children?.()}
        </Select.Positioner>
      </Select.Portal>
    {:else if mode === 'popup'}
      <Select.Trigger />
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            {#if withInput}
              <Select.Input aria-label="Filter" />
            {/if}
            {@render children?.()}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    {:else if mode === 'list'}
      <Select.Trigger />
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Input aria-label="Filter" />
            <Select.List>
              {@render children?.()}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    {/if}
  </Select.Root>
</Select.FilterProvider>
