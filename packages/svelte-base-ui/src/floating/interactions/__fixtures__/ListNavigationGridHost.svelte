<script lang="ts">
  import { mergePropsN } from '../../../merge-props/index.js';
  import {
    FOCUSABLE_ATTRIBUTE,
    FloatingFocusManager,
    FloatingRootStore,
    createClick,
    createDismiss,
    createFloating,
    createListNavigation,
  } from '../../index.js';
  import { gridNavigationWithColumns } from './gridNavigationWithColumns.js';

  interface Props {
    variant?: 'grid' | 'complex';
    orientation?: 'horizontal' | 'both';
    loopFocus?: boolean;
    rtl?: boolean;
  }

  let {
    variant = 'grid',
    orientation = 'horizontal',
    loopFocus = false,
    rtl = false,
  }: Props = $props();

  const cols = $derived(variant === 'complex' ? 7 : 5);
  const count = $derived(variant === 'complex' ? 37 : 49);
  const disabledIndices = $derived(
    variant === 'complex'
      ? [0, 1, 2, 3, 4, 5, 6, 9, 14, 23, 35]
      : [0, 1, 2, 3, 4, 5, 6, 7, 10, 15, 45, 48],
  );
  const grid = $derived(gridNavigationWithColumns(cols));

  let open = $state(false);
  let activeIndex = $state<number | null>(null);
  const list: Array<HTMLElement | null> = [];

  const rootStore = new FloatingRootStore({
    open: () => open,
    onOpenChange(nextOpen, details) {
      if (!details.isCanceled) {
        open = nextOpen;
      }
    },
  });

  createFloating({
    rootContext: rootStore,
    placement: () => 'bottom-start',
  });

  const click = createClick(rootStore);
  const dismiss = createDismiss(rootStore);
  const listNavigation = createListNavigation(rootStore, {
    listRef: () => list,
    activeIndex: () => activeIndex,
    onNavigate(index) {
      activeIndex = index;
    },
    orientation: () => orientation,
    loopFocus: () => loopFocus,
    rtl: () => rtl,
    openOnArrowKeyDown: () => false,
    disabledIndices: () => disabledIndices,
    grid: () => grid,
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

  const referenceProps = $derived(
    mergePropsN([click().reference, listNavigation().reference, dismiss().reference]),
  );

  const floatingProps = $derived(
    mergePropsN([
      { tabindex: -1, [FOCUSABLE_ATTRIBUTE]: '' },
      click().floating,
      listNavigation().floating,
      dismiss().floating,
    ]),
  );

  const itemProps = $derived(
    mergePropsN([click().item, listNavigation().item, dismiss().item]),
  );
</script>

<button type="button" {@attach refAttachment} {...referenceProps}>Reference</button>
{#if open}
  <FloatingFocusManager context={rootStore}>
    <div
      role={variant === 'grid' ? 'menu' : undefined}
      data-testid="floating"
      {@attach floatAttachment}
      {...floatingProps}
    >
      {#each Array.from({ length: count }, (_, index) => index) as index (index)}
        <button
          type="button"
          role="option"
          aria-selected={activeIndex === index}
          tabindex={activeIndex === index ? 0 : -1}
          disabled={disabledIndices.includes(index)}
          {@attach registerItem(index)}
          {...itemProps}
        >
          Item {index}
        </button>
      {/each}
    </div>
  </FloatingFocusManager>
{/if}
