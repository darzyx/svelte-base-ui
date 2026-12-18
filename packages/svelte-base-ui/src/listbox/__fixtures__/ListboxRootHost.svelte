<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { DirectionProvider } from '../../direction-provider/index.js';
  import { mergeProps } from '../../merge-props/index.js';
  import type { BaseUIEvent } from '../../types/index.js';
  import { ListboxPreview as Listbox } from '../index.js';
  import type {
    ListboxRootChangeEventDetails,
    ListboxRootHighlightEventDetails,
  } from '../types.js';

  interface TestItemDef {
    key?: any;
    value: any;
    text?: string;
    label?: string;
    disabled?: boolean;
    indicator?: string;
    onclick?: (event: BaseUIEvent<MouseEvent>) => void;
    onkeydown?: (event: BaseUIEvent<KeyboardEvent>) => void;
  }

  let {
    items = [
      { value: 'a', text: 'a' },
      { value: 'b', text: 'b' },
      { value: 'c', text: 'c' },
    ],
    value = $bindable<any>(),
    lockedValue = false,
    useControlledState = false,
    initialControlledValue = undefined,
    switchButtonValue = undefined,
    defaultValue = undefined,
    onValueChange = undefined,
    onItemHighlighted = undefined,
    disabled = false,
    multiple = false,
    activateOnFocus = false,
    orientation = 'vertical',
    direction = undefined,
    beforeButton = false,
    outsideButton = false,
    focusFirstOnMount = false,
    outerKeyDown = undefined,
    onListKeyDown = undefined,
    useRenderListKeyDown = false,
    slottedHost = undefined,
  }: {
    items?: TestItemDef[];
    value?: any;
    lockedValue?: boolean;
    useControlledState?: boolean;
    initialControlledValue?: any;
    switchButtonValue?: any;
    defaultValue?: any;
    onValueChange?: (value: any, details: ListboxRootChangeEventDetails) => void;
    onItemHighlighted?: (value: any, details: ListboxRootHighlightEventDetails) => void;
    disabled?: boolean;
    multiple?: boolean | 'opt-in';
    activateOnFocus?: boolean;
    orientation?: 'vertical' | 'horizontal';
    direction?: 'ltr' | 'rtl';
    beforeButton?: boolean;
    outsideButton?: boolean;
    focusFirstOnMount?: boolean;
    outerKeyDown?: (event: KeyboardEvent) => void;
    onListKeyDown?: (event: BaseUIEvent<KeyboardEvent>) => void;
    useRenderListKeyDown?: boolean;
    slottedHost?: HTMLElement;
  } = $props();

  let internalControlled = $state<any>(undefined);
  $effect.pre(() => {
    if (
      useControlledState &&
      internalControlled === undefined &&
      initialControlledValue !== undefined
    ) {
      internalControlled = initialControlledValue;
    }
  });

  let firstItemEl = $state<HTMLElement | null>(null);
  $effect.pre(() => {
    if (focusFirstOnMount && firstItemEl) {
      firstItemEl.focus();
    }
  });

  const portalToSlottedHost: Attachment<HTMLElement> = (node) => {
    const host = untrack(() => slottedHost);
    if (!host) {
      return undefined;
    }
    host.appendChild(node);
    return () => {
      node.remove();
    };
  };
</script>

{#snippet renderItems()}
  {#each items as item, idx (item.key !== undefined ? item.key : item.value)}
    {#if idx === 0 && focusFirstOnMount}
      <Listbox.Item
        bind:ref={firstItemEl}
        value={item.value}
        label={item.label}
        disabled={item.disabled}
        onclick={item.onclick}
        onkeydown={item.onkeydown}
      >
        {#if item.indicator}<Listbox.ItemIndicator>
            {item.indicator}
          </Listbox.ItemIndicator>{/if}{item.text ?? String(item.value)}
      </Listbox.Item>
    {:else}
      <Listbox.Item
        value={item.value}
        label={item.label}
        disabled={item.disabled}
        onclick={item.onclick}
        onkeydown={item.onkeydown}
      >
        {#if item.indicator}<Listbox.ItemIndicator>
            {item.indicator}
          </Listbox.ItemIndicator>{/if}{item.text ?? String(item.value)}
      </Listbox.Item>
    {/if}
  {/each}
{/snippet}

{#snippet renderList()}
  {#if slottedHost}
    <Listbox.List>
      <svelte:element this={'slot'}></svelte:element>
      <div {@attach portalToSlottedHost} style="display: contents">
        {@render renderItems()}
      </div>
    </Listbox.List>
  {:else if useRenderListKeyDown}
    <Listbox.List>
      {#snippet render(props)}
        <div {...mergeProps(props, { onkeydown: onListKeyDown })}>
          {@render renderItems()}
        </div>
      {/snippet}
    </Listbox.List>
  {:else}
    <Listbox.List onkeydown={onListKeyDown}>
      {@render renderItems()}
    </Listbox.List>
  {/if}
{/snippet}

{#snippet renderRoot()}
  {#if lockedValue}
    <Listbox.Root
      bind:value={() => value, () => {}}
      {onValueChange}
      {onItemHighlighted}
      {disabled}
      {multiple}
      {activateOnFocus}
      {orientation}
    >
      {@render renderList()}
    </Listbox.Root>
  {:else if useControlledState}
    {#if switchButtonValue !== undefined}
      <button type="button" onclick={() => (internalControlled = switchButtonValue)}>
        switch
      </button>
    {/if}
    <Listbox.Root
      value={internalControlled}
      onValueChange={(next, details) => {
        onValueChange?.(next, details);
        if (!details.isCanceled) {
          internalControlled = next;
        }
      }}
      {onItemHighlighted}
      {disabled}
      {multiple}
      {activateOnFocus}
      {orientation}
    >
      {@render renderList()}
    </Listbox.Root>
  {:else if value !== undefined}
    <Listbox.Root
      bind:value
      {onValueChange}
      {onItemHighlighted}
      {disabled}
      {multiple}
      {activateOnFocus}
      {orientation}
    >
      {@render renderList()}
    </Listbox.Root>
  {:else}
    <Listbox.Root
      {defaultValue}
      {onValueChange}
      {onItemHighlighted}
      {disabled}
      {multiple}
      {activateOnFocus}
      {orientation}
    >
      {@render renderList()}
    </Listbox.Root>
  {/if}
{/snippet}

{#snippet renderBody()}
  {#if beforeButton}
    <button type="button">Before</button>
  {/if}
  {#if direction}
    <DirectionProvider {direction}>
      {@render renderRoot()}
    </DirectionProvider>
  {:else}
    {@render renderRoot()}
  {/if}
  {#if outsideButton}
    <button type="button">Outside</button>
  {/if}
{/snippet}

{#if outerKeyDown}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div onkeydown={outerKeyDown}>
    {@render renderBody()}
  </div>
{:else}
  <div>
    {@render renderBody()}
  </div>
{/if}
