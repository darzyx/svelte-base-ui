<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import FocusGuard from '../../floating/FocusGuard.svelte';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { addEventListener } from '../../utils/addEventListener.js';
  import { mergeCleanups } from '../../utils/mergeCleanups.js';
  import { ownerDocument, ownerWindow } from '../../utils/owner.js';
  import { serializeStyle } from '../../utils/style.js';
  import { createTimeout } from '../../utils/timeout.svelte.js';
  import { visuallyHidden } from '../../utils/visuallyHidden.js';
  import {
    activeElement,
    contains,
    getTarget,
    matchesFocusVisible as isFocusVisible,
  } from '../../floating/utils/element.js';
  import { useToastProviderContext } from '../ToastContext.svelte.js';
  import type { ToastViewportProps, ToastViewportState } from '../types.js';

  const viewportMapping: StateAttributesMapping<ToastViewportState> = {
    expanded(value) {
      return value ? { 'data-expanded': '' } : null;
    },
  };

  const visuallyHiddenStyle = serializeStyle(visuallyHidden);

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ToastViewportProps = $props();

  const store = useToastProviderContext();
  const windowFocusTimeout = createTimeout();

  let viewportEl = $state.raw<HTMLElement | null>(null);
  let markedReadyForMouseLeave = false;
  let touchActive = false;

  const toasts = $derived(store.toasts);
  const isEmpty = $derived(toasts.length === 0);
  const focused = $derived(store.focused);
  const expanded = $derived(store.expanded);
  const prevFocusElement = $derived(store.prevFocusElement);
  const frontmostHeight = $derived(toasts[0]?.height);

  const hasTransitioningToasts = $derived(
    toasts.some((toast) => toast.transitionStatus === 'ending'),
  );
  const highPriorityToasts = $derived(toasts.filter((toast) => toast.priority === 'high'));

  /**
   * Ends one of the interactions that pause the timers, resuming them once none remains.
   */
  function setAndResumeTimers(
    key: 'hovering' | 'focused' | 'isWindowFocused',
    value: boolean,
  ): void {
    store.set(key, value);
    if (!store.expandedOrOutOfFocus) {
      store.resumeTimers();
    }
  }

  $effect(() => {
    // Window focus is tracked even while empty, so toasts added in the background start paused.
    // `isEmpty` only toggles the F6 and touch listeners.
    const viewport = viewportEl;
    if (!viewport) {
      return undefined;
    }

    const win = ownerWindow(viewport);
    const doc = ownerDocument(viewport);

    // Listen globally for F6 so we can force-focus the viewport.
    function handleGlobalKeyDown(event: KeyboardEvent) {
      // Skip presses another viewport already handled.
      if (event.key !== 'F6' || event.defaultPrevented) {
        return;
      }

      event.preventDefault();
      // Set the restore target before focusing: consumer focus handlers may close the toasts.
      store.set('prevFocusElement', activeElement(doc) as HTMLElement | null);
      // `handleFocus` pauses only on visible focus, which script focus doesn't get everywhere.
      (
        viewport as HTMLElement & {
          focus: (
            options?: Parameters<HTMLElement['focus']>[0] & { focusVisible?: boolean },
          ) => void;
        }
      )?.focus({ preventScroll: true, focusVisible: true });
    }

    function handleWindowBlur(event: FocusEvent) {
      if (getTarget(event) !== win) {
        return;
      }

      windowFocusTimeout.clear();
      store.set('isWindowFocused', false);
      store.pauseTimers();
    }

    function handleWindowFocus(event: FocusEvent) {
      if (event.relatedTarget) {
        return;
      }

      // This capture listener also sees element focus, e.g. a click on a toast while nothing
      // had focus. Wait for `handleFocus` so keyboard focus inside the viewport keeps the pause,
      // and resume after the flag flips so toasts added in between start running too.
      windowFocusTimeout.start(0, () => setAndResumeTimers('isWindowFocused', true));
    }

    return mergeCleanups(
      addEventListener(win, 'blur', handleWindowBlur, true),
      addEventListener(win, 'focus', handleWindowFocus, true),
      !isEmpty && addEventListener(win, 'keydown', handleGlobalKeyDown),
      !isEmpty && addEventListener(doc, 'pointerdown', store.handleDocumentPointerDown, true),
    );
  });

  function handleFocusGuard(event: FocusEvent) {
    // If we're coming off the container, move to the first toast that can hold
    // focus, skipping toasts that are animating out or inert because they're limited.
    const firstFocusableToast =
      event.relatedTarget === store.viewport
        ? toasts.find((toast) => toast.transitionStatus !== 'ending' && !toast.limited)
        : undefined;

    if (firstFocusableToast) {
      firstFocusableToast.ref?.current?.focus();
    } else {
      store.restoreFocusToPrevElement();
    }
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.defaultPrevented) {
      return;
    }

    const isF6 = event.key === 'F6';
    if (isF6) {
      // Keep F6 pressed inside the viewport away from the global F6 listeners (including this
      // one's), which would pull focus back to the viewport. Without a return target, leave the
      // default action to the browser.
      event.stopPropagation();
    }

    if (
      (isF6 || (event.key === 'Tab' && event.shiftKey && getTarget(event) === store.viewport)) &&
      store.prevFocusElement &&
      store.restoreFocusToPrevElement()
    ) {
      // Cancel only if focus moved: a hidden or disabled return target leaves the
      // browser free to move focus. `handleBlur` resumes the timers.
      event.preventDefault();
    }
  }

  function flushMouseLeave() {
    const hasEndingToasts = store.toasts.some((toast) => toast.transitionStatus === 'ending');

    if (hasEndingToasts || touchActive || !markedReadyForMouseLeave) {
      return;
    }

    // Apply any mouseleave that was deferred until transitions finished.
    setAndResumeTimers('hovering', false);
    markedReadyForMouseLeave = false;
  }

  $effect(() => {
    void hasTransitioningToasts;
    flushMouseLeave();
  });

  function handleDocumentMouseOver(event: MouseEvent) {
    if (store.hovering && !contains(store.viewport, getTarget(event) as Element | null)) {
      handleMouseLeave();
    }
  }

  $effect(() => {
    const viewport = viewportEl;
    if (!expanded || !viewport) {
      return undefined;
    }

    // When the toast under the pointer is removed, the browser sends no `mouseout` from the
    // viewport, so `onmouseleave` never fires. The next `mouseover` outside the viewport
    // is the only sign that the pointer has left.
    return addEventListener(ownerDocument(viewport), 'mouseover', handleDocumentMouseOver, true);
  });

  function handleMouseEnter() {
    store.pauseTimers();
    store.set('hovering', true);
    markedReadyForMouseLeave = false;
  }

  function handleMouseLeave() {
    // Defer to `flushMouseLeave`: while toasts are transitioning out or a touch gesture is active it
    // records the intent and collapses later; otherwise it collapses immediately.
    markedReadyForMouseLeave = true;
    flushMouseLeave();
  }

  function handlePointerDown(event: PointerEvent) {
    // The browser moves focus after `pointerdown`, so this still sees the previous element.
    store.recordPointerFocusOrigin();

    if (event.pointerType === 'touch') {
      touchActive = true;
    }
  }

  function handlePointerEnd(event: PointerEvent) {
    if (event.pointerType !== 'touch') {
      return;
    }

    touchActive = false;
    flushMouseLeave();
  }

  function handleFocus() {
    if (focused) {
      return;
    }

    // Only set focused when the active element is focus-visible.
    // This prevents the viewport from staying expanded when clicking inside without
    // keyboard navigation.
    const activeEl = activeElement(ownerDocument(store.viewport));
    if (contains(store.viewport, activeEl) && isFocusVisible(activeEl)) {
      store.set('focused', true);
      store.pauseTimers();
    }
  }

  function handleBlur(event: FocusEvent) {
    if (!focused || contains(store.viewport, event.relatedTarget as HTMLElement | null)) {
      return;
    }

    setAndResumeTimers('focused', false);
  }

  const viewportAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      viewportEl = node;
      store.setViewport(node);
    });
    return () => {
      untrack(() => {
        if (viewportEl === node) {
          viewportEl = null;
          store.setViewport(null);
        }
      });
    };
  };

  const componentState = $derived<ToastViewportState>({
    expanded,
  });

  const renderProps = $derived([
    {
      tabindex: -1,
      role: 'region',
      'aria-live': 'polite',
      'aria-atomic': false,
      'aria-relevant': 'additions text',
      'aria-label': 'Notifications',
      onmouseenter: handleMouseEnter,
      onmouseover: handleMouseEnter,
      onmousemove: handleMouseEnter,
      onmouseleave: handleMouseLeave,
      onmouseout(event: MouseEvent) {
        if (!contains(viewportEl, event.relatedTarget as Element | null)) {
          handleMouseLeave();
        }
      },
      onfocusin: handleFocus,
      onfocusout: handleBlur,
      onkeydown: handleKeyDown,
      onclick: handleFocus,
      onpointerdown: handlePointerDown,
      onpointerup: handlePointerEnd,
      onpointercancel: handlePointerEnd,
      style: {
        '--toast-frontmost-height': frontmostHeight ? `${frontmostHeight}px` : undefined,
      },
    },
    restProps,
  ]);
</script>

{#if !isEmpty && prevFocusElement}
  <FocusGuard onfocus={handleFocusGuard} />
{/if}

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={viewportMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={viewportAttachment}
  props={renderProps}
>
  {#if !isEmpty && prevFocusElement}
    <FocusGuard onfocus={handleFocusGuard} />
  {/if}
  {@render children?.()}
  {#if !isEmpty && prevFocusElement}
    <FocusGuard onfocus={handleFocusGuard} />
  {/if}
</Render>

{#if !focused && highPriorityToasts.length > 0}
  <div style={visuallyHiddenStyle}>
    {#each highPriorityToasts as toast (toast.id)}
      <div role="alert" aria-atomic="true">
        <div>{toast.title}</div>
        <div>{toast.description}</div>
      </div>
    {/each}
  </div>
{/if}
