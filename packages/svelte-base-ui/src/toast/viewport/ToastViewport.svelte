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
  let handlingFocusGuard = false;
  let markedReadyForMouseLeave = false;
  let touchActive = false;

  const isEmpty = $derived(store.isEmpty);
  const toasts = $derived(store.toasts);
  const focused = $derived(store.focused);
  const expanded = $derived(store.expanded);
  const prevFocusElement = $derived(store.prevFocusElement);
  const frontmostHeight = $derived(toasts[0]?.height);

  const hasTransitioningToasts = $derived(
    toasts.some((toast) => toast.transitionStatus === 'ending'),
  );
  const highPriorityToasts = $derived(toasts.filter((toast) => toast.priority === 'high'));

  $effect(() => {
    const viewport = viewportEl;
    if (!viewport || isEmpty) {
      return undefined;
    }

    const win = ownerWindow(viewport);
    const doc = ownerDocument(viewport);

    // Listen globally for F6 so we can force-focus the viewport.
    function handleGlobalKeyDown(event: KeyboardEvent) {
      if (event.key === 'F6' && getTarget(event) !== viewport) {
        event.preventDefault();
        store.set('prevFocusElement', activeElement(doc) as HTMLElement | null);
        viewport?.focus({ preventScroll: true });
        store.pauseTimers();
        store.set('focused', true);
      }
    }

    function handleWindowBlur(event: FocusEvent) {
      if (getTarget(event) !== win) {
        return;
      }

      store.set('isWindowFocused', false);
      store.pauseTimers();
    }

    function handleWindowFocus(event: FocusEvent) {
      if (event.relatedTarget) {
        return;
      }

      const target = getTarget(event);
      const activeEl = activeElement(ownerDocument(viewport));
      if (
        target === win ||
        !contains(viewport, target as HTMLElement | null) ||
        !isFocusVisible(activeEl)
      ) {
        store.resumeTimers();
      }

      // Wait for the `handleFocus` event to fire.
      windowFocusTimeout.start(0, () => store.set('isWindowFocused', true));
    }

    return mergeCleanups(
      addEventListener(win, 'keydown', handleGlobalKeyDown),
      addEventListener(win, 'blur', handleWindowBlur, true),
      addEventListener(win, 'focus', handleWindowFocus, true),
      addEventListener(doc, 'pointerdown', store.handleDocumentPointerDown, true),
    );
  });

  function handleFocusGuard(event: FocusEvent) {
    if (contains(store.viewport, event.currentTarget as Element | null)) {
      handlingFocusGuard = true;
    }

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
    if (event.key === 'Tab' && event.shiftKey && getTarget(event) === store.viewport) {
      event.preventDefault();
      // Restoring focus blurs the viewport, and `handleBlur` resumes the timers
      // from there. Resuming here as well would also fire when the previously
      // focused element lives inside the viewport, letting toasts dismiss out
      // from under the keyboard.
      store.restoreFocusToPrevElement();
    }
  }

  function flushMouseLeave() {
    const hasEndingToasts = store.toasts.some((toast) => toast.transitionStatus === 'ending');

    if (hasEndingToasts || touchActive || !markedReadyForMouseLeave) {
      return;
    }

    // Apply any mouseleave that was deferred until transitions finished.
    store.set('hovering', false);
    if (!store.expandedOrOutOfFocus) {
      store.resumeTimers();
    }
    markedReadyForMouseLeave = false;
  }

  $effect(() => {
    void hasTransitioningToasts;
    flushMouseLeave();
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

  function handleFocus(event: Event) {
    if (
      handlingFocusGuard ||
      (event.target instanceof Element && event.target.hasAttribute('data-base-ui-focus-guard'))
    ) {
      handlingFocusGuard = false;
      return;
    }

    if (focused) {
      return;
    }

    // Only set focused when the active element is focus-visible.
    // This prevents the viewport from staying expanded when clicking inside without
    // keyboard navigation.
    if (isFocusVisible(activeElement(ownerDocument(store.viewport)))) {
      store.set('focused', true);
      store.pauseTimers();
    }
  }

  function handleBlur(event: FocusEvent) {
    if (!focused || contains(store.viewport, event.relatedTarget as HTMLElement | null)) {
      return;
    }

    store.set('focused', false);
    if (!store.expandedOrOutOfFocus) {
      store.resumeTimers();
    }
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
