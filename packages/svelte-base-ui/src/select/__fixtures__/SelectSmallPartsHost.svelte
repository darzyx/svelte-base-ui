<script lang="ts">
  import { Select } from '../index.js';
  import type { Attachment } from 'svelte/attachments';
  import SelectStoreProbe from './SelectStoreProbe.svelte';
  import type { SelectStore } from '../store/SelectStore.svelte.js';

  let {
    mode = 'group-with-label',
    labelMounted = true,
    labels = 'old',
    labelId = undefined,
    labelAttachment = undefined,
    indicatorValue = 'b',
    keepMounted = false,
    onStore = undefined,
    onOpenChange = undefined,
    rootId = 'first',
    modal = true,
    disabled = false,
    commandProbe = false,
  }: {
    mode?:
      | 'item-text-outside'
      | 'group-with-label'
      | 'group-associate'
      | 'group-label-default'
      | 'group-label-override'
      | 'group-label-outside'
      | 'group-label-unmount'
      | 'group-label-overlap'
      | 'group-label-id-switch'
      | 'indicator-multiple-deselect'
      | 'indicator-controlled'
      | 'store-sync'
      | 'store-command-probe';
    labelMounted?: boolean;
    labels?: 'old' | 'both' | 'new';
    labelId?: string | undefined;
    labelAttachment?: Attachment<HTMLElement> | undefined;
    indicatorValue?: string;
    keepMounted?: boolean;
    onStore?: ((store: SelectStore) => void) | undefined;
    onOpenChange?: ((open: boolean, details: any) => void) | undefined;
    rootId?: string;
    modal?: boolean;
    disabled?: boolean;
    commandProbe?: boolean;
  } = $props();
</script>

{#if mode === 'item-text-outside'}
  <Select.Root open>
    <Select.Positioner>
      <Select.ItemText />
    </Select.Positioner>
  </Select.Root>
{:else if mode === 'group-with-label'}
  <Select.Root open>
    <Select.Positioner>
      <Select.Group>
        <Select.GroupLabel>Fruits</Select.GroupLabel>
        <Select.Item value="apple">Apple</Select.Item>
        <Select.Item value="banana">Banana</Select.Item>
      </Select.Group>
    </Select.Positioner>
  </Select.Root>
{:else if mode === 'group-associate'}
  <Select.Root open>
    <Select.Positioner>
      <Select.Group>
        <Select.GroupLabel>Vegetables</Select.GroupLabel>
        <Select.Item value="carrot">Carrot</Select.Item>
        <Select.Item value="lettuce">Lettuce</Select.Item>
      </Select.Group>
    </Select.Positioner>
  </Select.Root>
{:else if mode === 'group-label-default'}
  <Select.Root open>
    <Select.Group>
      <Select.GroupLabel>Fruits</Select.GroupLabel>
    </Select.Group>
  </Select.Root>
{:else if mode === 'group-label-override'}
  <Select.Root open>
    <Select.Group>
      <Select.GroupLabel aria-hidden={undefined}>Fruits</Select.GroupLabel>
    </Select.Group>
  </Select.Root>
{:else if mode === 'group-label-outside'}
  <Select.Root open>
    <Select.GroupLabel />
  </Select.Root>
{:else if mode === 'group-label-unmount'}
  <Select.Root open>
    <Select.Group>
      {#if labelMounted}
        <Select.GroupLabel id="group-label">Fruits</Select.GroupLabel>
      {/if}
    </Select.Group>
  </Select.Root>
{:else if mode === 'group-label-overlap'}
  <Select.Root open>
    <Select.Group>
      {#if labels !== 'new'}
        <Select.GroupLabel id="old-label">Old</Select.GroupLabel>
      {/if}
      {#if labels !== 'old'}
        <Select.GroupLabel id="new-label">New</Select.GroupLabel>
      {/if}
    </Select.Group>
  </Select.Root>
{:else if mode === 'group-label-id-switch'}
  <Select.Root open>
    <Select.Group>
      <Select.GroupLabel id={labelId} {@attach labelAttachment}>Fruits</Select.GroupLabel>
    </Select.Group>
  </Select.Root>
{:else if mode === 'indicator-multiple-deselect'}
  <Select.Root multiple defaultOpen defaultValue={['a']}>
    <Select.Trigger>
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">
            a
            <Select.ItemIndicator keepMounted data-testid="indicator" />
          </Select.Item>
          <Select.Item value="b">b</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'indicator-controlled'}
  <Select.Root value={indicatorValue} open>
    <Select.Trigger />
    <Select.Positioner>
      <Select.Popup>
        <Select.Item value="a">
          a
          <Select.ItemIndicator {keepMounted} data-testid="indicator" />
        </Select.Item>
        <Select.Item value="b">b</Select.Item>
      </Select.Popup>
    </Select.Positioner>
  </Select.Root>
{:else if mode === 'store-sync'}
  <Select.Root id={rootId} {modal} {disabled}>
    <SelectStoreProbe {onStore} />
    <Select.Trigger />
  </Select.Root>
{:else if mode === 'store-command-probe'}
  <Select.Root {onOpenChange}>
    <SelectStoreProbe {onStore} invokeSetOpen={commandProbe} />
    <Select.Trigger />
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="alpha">alpha</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{/if}
