<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createTransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { transitionStatusMapping } from '../../internals/stateAttributesMapping.js';
  import { Timeout } from '../../utils/timeout.svelte.js';
  import {
    getMaxScrollOffset,
    normalizeScrollOffset,
    SCROLL_EDGE_TOLERANCE_PX,
  } from '../utils.js';
  import {
    useSelectPositionerContext,
    useSelectRootContext,
  } from '../SelectContext.svelte.js';
  import type { SelectScrollArrowProps, SelectScrollArrowState } from '../types.js';

  function getTargetScrollTop(
    items: Array<HTMLElement | null>,
    isUp: boolean,
    scrollTop: number,
    clientHeight: number,
    scrollArrowHeight: number,
    maxScrollTop: number,
  ): number {
    if (isUp) {
      let firstVisibleIndex = 0;
      const visibleTop = scrollTop + scrollArrowHeight - SCROLL_EDGE_TOLERANCE_PX;

      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (item && item.offsetTop >= visibleTop) {
          firstVisibleIndex = i;
          break;
        }
      }

      const targetIndex = Math.max(0, firstVisibleIndex - 1);
      const targetItem = items[targetIndex];
      return targetIndex < firstVisibleIndex && targetItem
        ? normalizeScrollOffset(targetItem.offsetTop - scrollArrowHeight, maxScrollTop)
        : 0;
    }

    let lastVisibleIndex = items.length - 1;
    const visibleBottom = scrollTop + clientHeight - scrollArrowHeight + SCROLL_EDGE_TOLERANCE_PX;

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (item && item.offsetTop + item.offsetHeight > visibleBottom) {
        lastVisibleIndex = Math.max(0, i - 1);
        break;
      }
    }

    const targetIndex = Math.min(items.length - 1, lastVisibleIndex + 1);
    const targetItem = items[targetIndex];
    return targetIndex > lastVisibleIndex && targetItem
      ? normalizeScrollOffset(
          targetItem.offsetTop + targetItem.offsetHeight - clientHeight + scrollArrowHeight,
          maxScrollTop,
        )
      : maxScrollTop;
  }

  let {
    direction,
    keepMounted = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectScrollArrowProps & { direction: 'up' | 'down' } = $props();

  const isUp = $derived(direction === 'up');

  const store = useSelectRootContext();
  const positioner = useSelectPositionerContext();

  const stateVisible = $derived(isUp ? store.scrollUpArrowVisible : store.scrollDownArrowVisible);
  const visible = $derived(stateVisible && store.openMethod !== 'touch');

  const timeout = Timeout.create();
  let arrowElement = $state.raw<HTMLDivElement | null>(null);

  const transition = createTransitionStatus(() => visible);

  $effect.pre(() => {
    return store.registerScrollArrow();
  });

  createOpenChangeComplete({
    open: () => visible,
    getElement: () => arrowElement,
    onComplete() {
      if (!visible) {
        transition.setMounted(false);
      }
    },
  });

  $effect(() => () => timeout.clear());

  function onmousemove(event: MouseEvent): void {
    if ((event.movementX === 0 && event.movementY === 0) || timeout.isStarted()) {
      return;
    }

    store.setHighlightedElement(null, false);

    function scrollNextItem(): void {
      const scroller = store.listElement ?? store.popupElement;
      if (!scroller) {
        return;
      }

      store.setHighlightedElement(null, false);
      store.handleScrollArrowVisibility(scroller);

      const maxScrollTop = getMaxScrollOffset(scroller.scrollHeight, scroller.clientHeight);
      const scrollTop = normalizeScrollOffset(scroller.scrollTop, maxScrollTop);
      const isScrolledToEdge = scrollTop === (isUp ? 0 : maxScrollTop);
      const items = store.getItemElements();

      if (scrollTop !== scroller.scrollTop) {
        scroller.scrollTop = scrollTop;
      }

      if (isScrolledToEdge) {
        timeout.clear();
        return;
      }

      if (items.length > 0) {
        const scrollArrowHeight = arrowElement?.offsetHeight || 0;
        scroller.scrollTop = getTargetScrollTop(
          items,
          isUp,
          scrollTop,
          scroller.clientHeight,
          scrollArrowHeight,
          maxScrollTop,
        );
      }

      timeout.start(40, scrollNextItem);
    }

    timeout.start(40, scrollNextItem);
  }

  function onmouseleave(): void {
    timeout.clear();
  }

  const arrowAttachment: Attachment<HTMLElement> = (node) => {
    const divNode = node as HTMLDivElement;
    const arrowRef = isUp ? positioner.scrollUpArrowRef : positioner.scrollDownArrowRef;
    untrack(() => {
      arrowElement = divNode;
      arrowRef.current = divNode;
    });
    return () => {
      untrack(() => {
        if (arrowElement === divNode) {
          arrowElement = null;
        }
        if (arrowRef.current === divNode) {
          arrowRef.current = null;
        }
      });
    };
  };

  const shouldRender = $derived(transition.mounted || keepMounted);

  const componentState = $derived<SelectScrollArrowState>({
    direction,
    visible,
    side: positioner.side,
    transitionStatus: transition.transitionStatus,
  });

  const renderProps = $derived([
    {
      'aria-hidden': 'true' as const,
      style: {
        position: 'absolute' as const,
      },
      onmousemove,
      onmouseleave,
    },
    restProps,
  ]);
</script>

{#if shouldRender}
  <Render
    defaultTagName="div"
    {render}
    state={componentState}
    stateAttributesMapping={transitionStatusMapping}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={arrowAttachment}
    props={renderProps}
  >
    {#if children}
      {@render children()}
    {:else}
      {isUp ? '▲' : '▼'}
    {/if}
  </Render>
{/if}
