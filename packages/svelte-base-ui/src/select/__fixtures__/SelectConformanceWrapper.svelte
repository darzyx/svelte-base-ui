<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Select } from '../index.js';

  let {
    mode = 'root-open',
    alignItemWithTrigger = false,
    children,
  }: {
    mode?:
      | 'root-open'
      | 'positioner'
      | 'portal'
      | 'portal-positioner'
      | 'popup'
      | 'item'
      | 'group'
      | 'label';
    alignItemWithTrigger?: boolean;
    children?: Snippet;
  } = $props();
</script>

{#if mode === 'root-open'}
  <Select.Root open>
    {@render children?.()}
  </Select.Root>
{:else if mode === 'positioner'}
  <Select.Root open>
    <Select.Positioner {alignItemWithTrigger}>
      {@render children?.()}
    </Select.Positioner>
  </Select.Root>
{:else if mode === 'portal'}
  <Select.Root open>
    <Select.Portal>
      {@render children?.()}
    </Select.Portal>
  </Select.Root>
{:else if mode === 'portal-positioner'}
  <Select.Root open>
    <Select.Portal>
      <Select.Positioner {alignItemWithTrigger}>
        {@render children?.()}
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'popup'}
  <Select.Root open>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {@render children?.()}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'item'}
  <Select.Root open>
    <Select.Trigger>
      <Select.Value />
    </Select.Trigger>
    <Select.Positioner>
      <Select.Item value="">
        {@render children?.()}
      </Select.Item>
    </Select.Positioner>
  </Select.Root>
{:else if mode === 'group'}
  <Select.Root open>
    <Select.Group>
      {@render children?.()}
    </Select.Group>
  </Select.Root>
{:else if mode === 'label'}
  <Select.Root>
    {@render children?.()}
    <Select.Trigger />
    <Select.Portal>
      <Select.Positioner />
    </Select.Portal>
  </Select.Root>
{/if}
