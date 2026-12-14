<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { Select } from '../index.js';

  let {
    mode = 'list-scroller',
    itemOffsets = [0, 40, 80, 120, 160, 200, 240, 280, 320, 360],
    withItems = true,
    scrollerAttachment,
    makeItemAttachment,
  }: {
    mode?: 'list-scroller' | 'popup-scroller' | 'no-popup';
    itemOffsets?: number[];
    withItems?: boolean;
    scrollerAttachment?: Attachment<HTMLElement> | undefined;
    makeItemAttachment?: ((offsetTop: number) => Attachment<HTMLElement>) | undefined;
  } = $props();
</script>

{#if mode === 'list-scroller'}
  <Select.Root open>
    <Select.Trigger>Open</Select.Trigger>
    <Select.Portal>
      <Select.Positioner alignItemWithTrigger={false}>
        <Select.Popup>
          <Select.ScrollUpArrow keepMounted data-testid="up" />
          <Select.List {@attach scrollerAttachment}>
            {#each itemOffsets as offsetTop, index (index)}
              <Select.Item
                value={`item-${index}`}
                {@attach makeItemAttachment?.(offsetTop)}
              >
                Item {index}
              </Select.Item>
            {/each}
          </Select.List>
          <Select.ScrollDownArrow keepMounted data-testid="down" />
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'popup-scroller'}
  <Select.Root open>
    <Select.Trigger>Open</Select.Trigger>
    <Select.Portal>
      <Select.Positioner alignItemWithTrigger={false}>
        <Select.Popup {@attach scrollerAttachment}>
          <Select.ScrollUpArrow keepMounted data-testid="up" />
          {#if withItems}
            {#each itemOffsets as offsetTop, index (index)}
              <Select.Item
                value={`item-${index}`}
                {@attach makeItemAttachment?.(offsetTop)}
              >
                Item {index}
              </Select.Item>
            {/each}
          {/if}
          <Select.ScrollDownArrow keepMounted data-testid="down" />
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'no-popup'}
  <Select.Root open>
    <Select.Trigger>Open</Select.Trigger>
    <Select.Portal>
      <Select.Positioner alignItemWithTrigger={false}>
        <Select.ScrollDownArrow keepMounted data-testid="down" />
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{/if}
