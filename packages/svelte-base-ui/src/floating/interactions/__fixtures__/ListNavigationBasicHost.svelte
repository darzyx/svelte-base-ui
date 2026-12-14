<script lang="ts">
  import { mergePropsN } from '../../../merge-props/index.js';
  import type { DisabledIndices } from '../../../internals/composite/composite.js';
  import {
    FOCUSABLE_ATTRIBUTE,
    FloatingRootStore,
    createClick,
    createDismiss,
    createListNavigation,
    type ListNavigationOrientation,
  } from '../../index.js';

  interface Props {
    mode?: 'basic' | 'autocomplete' | 'combobox';
    disableFirstItem?: boolean;
    hideFirstItem?: boolean;
    firstItemStyle?: string;
    orientation?: ListNavigationOrientation;
    triggerOrientation?: ListNavigationOrientation;
    rtl?: boolean;
    loopFocus?: boolean;
    allowEscape?: boolean;
    virtual?: boolean;
    focusItemOnOpen?: boolean | 'auto';
    focusItemOnHover?: boolean;
    openOnArrowKeyDown?: boolean;
    selectedIndex?: number | null;
    disabledIndices?: DisabledIndices;
    resetOnPointerLeave?: boolean;
    id?: string;
    onNavigate?: (index: number | null, event: Event | undefined) => void;
  }

  let {
    mode = 'basic',
    disableFirstItem = false,
    hideFirstItem = false,
    firstItemStyle,
    orientation = 'vertical',
    triggerOrientation,
    rtl = false,
    loopFocus = false,
    allowEscape = false,
    virtual = false,
    focusItemOnOpen = 'auto',
    focusItemOnHover = true,
    openOnArrowKeyDown = true,
    selectedIndex = null,
    disabledIndices,
    resetOnPointerLeave = true,
    id,
    onNavigate,
  }: Props = $props();

  const autocompleteData = ['a', 'ab', 'abc', 'abcd'];
  const basicItems = ['one', 'two', 'three'];

  let open = $state(false);
  let activeIndex = $state<number | null>(null);
  let inputValue = $state('');
  const list: Array<HTMLElement | null> = [];

  const filteredAutocompleteItems = $derived(
    autocompleteData.filter((item) => item.toLowerCase().startsWith(inputValue.toLowerCase())),
  );

  const rootStore = new FloatingRootStore({
    open: () => open,
    onOpenChange(nextOpen, details) {
      if (!details.isCanceled) {
        open = nextOpen;
      }
    },
  });

  const click = createClick(rootStore, {
    enabled: () => mode !== 'autocomplete',
  });

  const dismiss = createDismiss(rootStore, {
    enabled: () => mode === 'autocomplete',
  });

  const listNavigation = createListNavigation(rootStore, {
    listRef: () => list,
    activeIndex: () => activeIndex,
    onNavigate(index, event) {
      activeIndex = index;
      onNavigate?.(index, event);
    },
    orientation: () => orientation,
    triggerOrientation: () => triggerOrientation ?? orientation,
    rtl: () => rtl,
    loopFocus: () => (mode === 'autocomplete' ? true : loopFocus),
    allowEscape: () => allowEscape,
    virtual: () => (mode === 'autocomplete' ? true : virtual),
    focusItemOnOpen: () => focusItemOnOpen,
    focusItemOnHover: () => focusItemOnHover,
    openOnArrowKeyDown: () => openOnArrowKeyDown,
    selectedIndex: () => selectedIndex,
    disabledIndices: () => disabledIndices,
    resetOnPointerLeave: () => resetOnPointerLeave,
    id: () => id,
  });

  const refAttachment = (node: HTMLElement) => {
    rootStore.setReferenceElement(node);
    return () => {
      if (rootStore.domReferenceElement === node) {
        rootStore.setReferenceElement(null);
      }
    };
  };

  const floatAttachment = (node: HTMLElement) => {
    rootStore.setFloatingElement(node);
    return () => {
      if (rootStore.floatingElement === node) {
        rootStore.setFloatingElement(null);
      }
    };
  };

  function registerItem(index: number) {
    return (node: HTMLElement) => {
      list[index] = node;
      return () => {
        if (list[index] === node) {
          list[index] = null;
        }
      };
    };
  }

  function isItemAriaDisabled(index: number): boolean | undefined {
    if (disableFirstItem && index === 0) {
      return true;
    }
    if (typeof disabledIndices === 'function') {
      return disabledIndices(index);
    }
    return disabledIndices?.includes(index);
  }

  function handleAutocompleteInput(event: Event): void {
    const value = (event.currentTarget as HTMLInputElement).value;
    inputValue = value;
    if (value) {
      activeIndex = null;
      open = true;
    } else {
      open = false;
    }
  }

  $effect.pre(() => {
    if (mode === 'autocomplete') {
      list.length = filteredAutocompleteItems.length;
    }
  });

  const referenceProps = $derived(
    mergePropsN([click().reference, dismiss().reference, listNavigation().reference]),
  );

  const floatingProps = $derived(
    mergePropsN([
      {
        tabindex: -1,
        [FOCUSABLE_ATTRIBUTE]: '',
      },
      click().floating,
      dismiss().floating,
      listNavigation().floating,
    ]),
  );

  const itemProps = $derived(
    mergePropsN([click().item, dismiss().item, listNavigation().item]),
  );
</script>

{#if mode === 'autocomplete'}
  <input
    data-testid="reference"
    placeholder="Enter fruit"
    aria-autocomplete="list"
    value={inputValue}
    {@attach refAttachment}
    {...mergePropsN([referenceProps, { oninput: handleAutocompleteInput }])}
  />
  {#if open}
    <div data-testid="floating" {@attach floatAttachment} {...floatingProps}>
      <ul>
        {#each filteredAutocompleteItems as item, index (item)}
          <li
            {@attach registerItem(index)}
            {...mergePropsN([
              itemProps,
              {
                onclick() {
                  inputValue = item;
                  open = false;
                  (rootStore.domReferenceElement as HTMLElement | null)?.focus();
                },
              },
            ])}
          >
            {item}
          </li>
        {/each}
      </ul>
    </div>
  {/if}
  <div data-testid="active-index">{activeIndex ?? ''}</div>
{:else if mode === 'combobox'}
  <input role="combobox" {@attach refAttachment} {...referenceProps} />
  {#if open}
    <div role="menu" {@attach floatAttachment} {...floatingProps}>
      <ul>
        {#each basicItems as label, index (label)}
          <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
          <li
            id={id ? `${id}-${index}` : undefined}
            data-testid={`item-${index}`}
            tabindex={-1}
            {@attach registerItem(index)}
            {...mergePropsN([{ 'aria-selected': activeIndex === index }, itemProps])}
          >
            {label}
          </li>
        {/each}
      </ul>
    </div>
  {/if}
{:else}
  <button type="button" {@attach refAttachment} {...referenceProps}>Open</button>
  {#if open}
    <div role="menu" {@attach floatAttachment} {...floatingProps}>
      <ul>
        {#each basicItems as label, index (label)}
          <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
          <li
            id={id ? `${id}-${index}` : undefined}
            data-testid={`item-${index}`}
            style={index === 0 ? (hideFirstItem ? 'display: none;' : firstItemStyle) : undefined}
            tabindex={-1}
            {@attach registerItem(index)}
            {...mergePropsN([
              {
                'aria-selected': activeIndex === index,
                'aria-disabled': isItemAriaDisabled(index),
              },
              itemProps,
            ])}
          >
            {label}
          </li>
        {/each}
      </ul>
    </div>
  {/if}
{/if}
