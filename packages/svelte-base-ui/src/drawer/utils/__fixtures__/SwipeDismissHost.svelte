<script lang="ts">
  import { Render } from '../../../use-render/index.js';
  import {
    createSwipeDismiss,
    type CreateSwipeDismissOptions,
    type SwipeDirection,
  } from '../createSwipeDismiss.svelte.js';

  interface Props {
    enabled?: boolean;
    directions?: SwipeDirection[];
    testId?: string;
    mode?: 'pointer' | 'touch';
    swipeThreshold?: CreateSwipeDismissOptions['swipeThreshold'];
    ignoreScrollableAncestors?: boolean;
    ignoreSelectorWhenTouch?: boolean;
    trackDrag?: boolean;
    extraStyle?: Record<string, string | undefined>;
    showResetButton?: boolean;
    bodySpacerHeight?: number;
    childVariant?:
      | 'none'
      | 'scrollable-pointer'
      | 'scrollable-touch'
      | 'scrollable-cross-axis'
      | 'prevented-pointer';
    onSwipeStart?: CreateSwipeDismissOptions['onSwipeStart'];
    onProgress?: CreateSwipeDismissOptions['onProgress'];
    onCancel?: CreateSwipeDismissOptions['onCancel'];
    onSwipingChange?: CreateSwipeDismissOptions['onSwipingChange'];
    onRelease?: CreateSwipeDismissOptions['onRelease'];
    onDismiss?: CreateSwipeDismissOptions['onDismiss'];
    onCaptureGetDragStyles?: (fn: () => Record<string, string | undefined>) => void;
  }

  let {
    enabled = true,
    directions = ['down'],
    testId = 'el',
    mode = 'pointer',
    swipeThreshold,
    ignoreScrollableAncestors = false,
    ignoreSelectorWhenTouch = true,
    trackDrag = true,
    extraStyle,
    showResetButton = false,
    bodySpacerHeight,
    childVariant = 'none',
    onSwipeStart,
    onProgress,
    onCancel,
    onSwipingChange,
    onRelease,
    onDismiss,
    onCaptureGetDragStyles,
  }: Props = $props();

  let element = $state.raw<HTMLElement | null>(null);

  const swipe = createSwipeDismiss({
    enabled: () => enabled,
    directions: () => directions,
    getElement: () => element,
    movementCssVars: { x: '--x', y: '--y' },
    get swipeThreshold() {
      return swipeThreshold;
    },
    get ignoreScrollableAncestors() {
      return ignoreScrollableAncestors;
    },
    get ignoreSelectorWhenTouch() {
      return ignoreSelectorWhenTouch;
    },
    get trackDrag() {
      return trackDrag;
    },
    get onSwipeStart() {
      return onSwipeStart;
    },
    get onProgress() {
      return onProgress;
    },
    get onCancel() {
      return onCancel;
    },
    get onSwipingChange() {
      return onSwipingChange;
    },
    get onRelease() {
      return onRelease;
    },
    get onDismiss() {
      return onDismiss;
    },
  });

  $effect.pre(() => {
    if (!swipe.swiping) {
      onCaptureGetDragStyles?.(swipe.getDragStyles);
    }
  });

  const dragStyles = $derived.by(() => {
    void swipe.swiping;
    return swipe.getDragStyles();
  });

  const eventProps = $derived(mode === 'touch' ? swipe.getTouchProps() : swipe.getPointerProps());

  const renderProps = $derived([
    eventProps,
    {
      'data-testid': testId,
      style: extraStyle ? { ...dragStyles, ...extraStyle } : dragStyles,
    },
  ]);
</script>

{#if bodySpacerHeight != null}
  <div style:height={`${bodySpacerHeight}px`}></div>
{/if}

{#if showResetButton}
  <button type="button" onclick={swipe.reset}>Reset</button>
{/if}

<Render defaultTagName="div" bind:ref={element} props={renderProps}>
  {#if childVariant === 'scrollable-pointer'}
    <div data-testid="scroll" style="overflow-y: auto; height: 100px">
      <div style="height: 200px"></div>
    </div>
  {:else if childVariant === 'scrollable-touch'}
    <div data-testid="touch-scroll" style="overflow-y: auto; max-height: 40px">
      <div style="height: 120px"></div>
    </div>
  {:else if childVariant === 'scrollable-cross-axis'}
    <div
      data-testid="scroll"
      style="overflow-x: auto; overflow-y: hidden; width: 100%; height: 100%"
    >
      <div style="width: 5000px; height: 20px"></div>
    </div>
  {:else if childVariant === 'prevented-pointer'}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div data-testid="child" onpointerdown={(event) => event.preventDefault()}></div>
  {/if}
</Render>
