<script lang="ts" generics="Data extends object = any">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createAnimationsFinished } from '../../internals/createAnimationsFinished.svelte.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { transitionStatusMapping } from '../../internals/stateAttributesMapping.js';
  import {
    setToastRootContext,
    useToastProviderContext,
  } from '../ToastContext.svelte.js';
  import type { ToastRootProps, ToastRootState, ToastSwipeDirection } from '../types.js';

  const SWIPE_THRESHOLD = 40;

  const toastRootMapping: StateAttributesMapping<ToastRootState> = {
    ...transitionStatusMapping,
    expanded(value) {
      return value ? { 'data-expanded': '' } : null;
    },
    limited(value) {
      return value ? { 'data-limited': '' } : null;
    },
    type(value) {
      return value ? { 'data-type': value } : null;
    },
    swiping(value) {
      return value ? { 'data-swiping': '' } : null;
    },
    swipeDirection(value) {
      return value ? { 'data-swipe-direction': value } : null;
    },
  };

  let {
    toast,
    swipeDirection: swipeDirectionProp = ['down', 'right'],
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ToastRootProps<Data> = $props();

  const store = useToastProviderContext();
  let rootEl = $state.raw<HTMLElement | null>(null);
  let titleId = $state<string | undefined>(undefined);
  let descriptionId = $state<string | undefined>(undefined);

  let swiping = $state(false);
  let swipeX = $state(0);
  let swipeY = $state(0);
  let activeSwipeDirection = $state<ToastSwipeDirection | undefined>(undefined);
  let dragStartX = 0;
  let dragStartY = 0;
  let dragging = false;

  const runOnceAnimationsFinish = createAnimationsFinished(() => rootEl);

  // Remove toast after exit transition finishes
  $effect(() => {
    if (toast.transitionStatus !== 'ending') {
      return undefined;
    }
    const controller = new AbortController();
    const toastId = toast.id;
    runOnceAnimationsFinish(() => {
      store.remove(toastId);
    }, controller.signal);
    return () => {
      controller.abort();
    };
  });

  // Measure height via ResizeObserver
  $effect(() => {
    const el = rootEl;
    if (!el) return undefined;
    const measure = () => {
      store.setToastHeight(toast.id, el.offsetHeight);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  });

  const allowedDirections = $derived(
    Array.isArray(swipeDirectionProp) ? swipeDirectionProp : [swipeDirectionProp],
  );

  function onpointerdown(event: PointerEvent): void {
    if (event.button !== 0 || allowedDirections.length === 0) return;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    dragging = true;
  }

  function onpointermove(event: PointerEvent): void {
    if (!dragging) return;
    const dx = event.clientX - dragStartX;
    const dy = event.clientY - dragStartY;

    if (!swiping && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
      const candidate: ToastSwipeDirection =
        Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      if (!allowedDirections.includes(candidate)) {
        dragging = false;
        return;
      }
      activeSwipeDirection = candidate;
      swiping = true;
      try {
        rootEl?.setPointerCapture?.(event.pointerId);
      } catch {
        // Ignore capture errors in synthetic events
      }
    }

    if (!swiping || !activeSwipeDirection) return;

    if (activeSwipeDirection === 'right') swipeX = Math.max(0, dx);
    else if (activeSwipeDirection === 'left') swipeX = Math.min(0, dx);
    else if (activeSwipeDirection === 'down') swipeY = Math.max(0, dy);
    else if (activeSwipeDirection === 'up') swipeY = Math.min(0, dy);
  }

  function onpointerup(event: PointerEvent): void {
    if (!dragging) return;
    dragging = false;
    try {
      if (rootEl?.hasPointerCapture?.(event.pointerId)) {
        rootEl.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore release errors
    }
    if (!swiping) return;

    const distance = Math.max(Math.abs(swipeX), Math.abs(swipeY));
    swiping = false;
    swipeX = 0;
    swipeY = 0;
    activeSwipeDirection = undefined;

    if (distance >= SWIPE_THRESHOLD) {
      store.close(toast.id);
    }
  }

  const index = $derived.by(() => {
    const idx = store.toasts.findIndex((t) => t.id === toast.id);
    return idx === -1 ? 0 : idx;
  });

  const offsetY = $derived.by(() => {
    let offset = 0;
    for (let i = 0; i < index; i += 1) {
      offset += store.toasts[i]?.height ?? 0;
    }
    return offset;
  });

  setToastRootContext({
    get toast() {
      return toast;
    },
    get titleId() {
      return titleId;
    },
    get descriptionId() {
      return descriptionId;
    },
    get behind() {
      return index > 0 && !store.expanded;
    },
    setTitleId(id) {
      titleId = id;
    },
    setDescriptionId(id) {
      descriptionId = id;
    },
  });

  const rootAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      rootEl = node;
    });
    return () => {
      untrack(() => {
        if (rootEl === node) {
          rootEl = null;
        }
      });
    };
  };

  const componentState = $derived<ToastRootState>({
    transitionStatus: toast.transitionStatus,
    expanded: store.expanded,
    limited: Boolean(toast.limited),
    type: toast.type,
    swiping,
    swipeDirection: activeSwipeDirection,
  });

  const renderProps = $derived([
    {
      role: toast.priority === 'high' ? 'alertdialog' : 'dialog',
      'aria-modal': 'false',
      'aria-labelledby': titleId,
      'aria-describedby': descriptionId,
      'aria-live': toast.priority === 'high' ? 'assertive' : 'polite',
      'aria-atomic': 'true',
      tabindex: 0,
      onpointerdown,
      onpointermove,
      onpointerup,
      onpointercancel: onpointerup,
      style: {
        '--toast-index': String(index),
        '--toast-offset-y': `${offsetY}px`,
        '--toast-height': `${toast.height ?? 0}px`,
        '--toast-swipe-movement-x': `${swipeX}px`,
        '--toast-swipe-movement-y': `${swipeY}px`,
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={toastRootMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={rootAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
