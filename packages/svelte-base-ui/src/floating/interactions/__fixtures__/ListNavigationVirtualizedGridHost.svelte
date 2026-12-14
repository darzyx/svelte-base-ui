<script lang="ts">
  import { mergePropsN } from '../../../merge-props/index.js';
  import type { DisabledIndices } from '../../../internals/composite/composite.js';
  import {
    FOCUSABLE_ATTRIBUTE,
    FloatingRootStore,
    createListNavigation,
    gridNavigation,
  } from '../../index.js';

  interface Props {
    totalItems?: number;
    initialActiveIndex?: number;
    loopFocus?: boolean;
    disabledIndices?: DisabledIndices;
    hiddenIndices?: Array<number>;
  }

  let {
    totalItems = 100,
    initialActiveIndex = 0,
    loopFocus = true,
    disabledIndices,
    hiddenIndices,
  }: Props = $props();

  const COLUMNS = 5;
  const VISIBLE_ROWS = 3;

  let open = $state(true);
  let activeIndex = $state<number | null>((() => initialActiveIndex)());
  const list: Array<HTMLElement | null> = [];

  $effect.pre(() => {
    list.length = totalItems;
  });

  const rootStore = new FloatingRootStore({
    open: () => open,
    onOpenChange(nextOpen, details) {
      if (!details.isCanceled) {
        open = nextOpen;
      }
    },
  });

  const listNavigation = createListNavigation(rootStore, {
    listRef: () => list,
    activeIndex: () => activeIndex,
    onNavigate(index) {
      activeIndex = index;
    },
    virtual: () => true,
    loopFocus: () => loopFocus,
    orientation: () => 'horizontal',
    disabledIndices: () => disabledIndices,
    grid: () => gridNavigation,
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

  const referenceProps = $derived(listNavigation().reference ?? {});
  const floatingProps = $derived(
    mergePropsN([
      { tabindex: -1, [FOCUSABLE_ATTRIBUTE]: '' },
      listNavigation().floating,
    ]),
  );
  const itemProps = $derived(listNavigation().item ?? {});
</script>

<input data-testid="virtual-grid-reference" {@attach refAttachment} {...referenceProps} />
{#if open}
  <div
    role="grid"
    data-testid="virtual-grid-floating"
    {@attach floatAttachment}
    {...floatingProps}
  >
    {#each Array.from({ length: VISIBLE_ROWS }, (_, rowIndex) => rowIndex) as rowIndex (rowIndex)}
      <div role="row">
        {#each Array.from({ length: COLUMNS }, (_, columnIndex) => columnIndex) as columnIndex (columnIndex)}
          {@const itemIndex = rowIndex * COLUMNS + columnIndex}
          {#if itemIndex < totalItems}
            <button
              type="button"
              role="gridcell"
              style={hiddenIndices?.includes(itemIndex) ? 'display: none;' : undefined}
              data-active={activeIndex === itemIndex ? '' : undefined}
              {@attach registerItem(itemIndex)}
              {...itemProps}
            >
              {itemIndex}
            </button>
          {/if}
        {/each}
      </div>
    {/each}
  </div>
{/if}
<span data-testid="virtual-grid-active-index" data-active-index={activeIndex ?? ''}></span>
