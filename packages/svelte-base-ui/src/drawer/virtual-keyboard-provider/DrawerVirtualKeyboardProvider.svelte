<script lang="ts">
  import { getComputedStyle, getParentNode, isHTMLElement } from '@floating-ui/utils/dom';
  import { addEventListener } from '../../utils/addEventListener.js';
  import { ownerDocument, ownerWindow } from '../../utils/owner.js';
  import { createAnimationFrame } from '../../utils/animationFrame.svelte.js';
  import { clamp } from '../../utils/clamp.js';
  import { platform } from '../../utils/platform/index.js';
  import { createTimeout } from '../../utils/timeout.svelte.js';
  import { useDialogRootContext } from '../../dialog/root/DialogRootContext.svelte.js';
  import {
    activeElement,
    closest,
    contains,
    getTarget,
    isInteractiveElement,
  } from '../../floating/utils/element.js';
  import { findScrollableTouchTarget } from '../utils/scrollable.js';
  import { getElementAtPoint } from '../utils/getElementAtPoint.js';
  import { DRAWER_KEYBOARD_INSET_VAR } from '../utils/constants.js';
  import { setDrawerVirtualKeyboardContext } from '../DrawerContext.svelte.js';
  import type { DrawerVirtualKeyboardProviderProps } from '../types.js';

  const KEYBOARD_RESIZE_THRESHOLD = 60;
  const KEYBOARD_VISIBILITY_MARGIN = 16;
  const KEYBOARD_REALIGN_INTERVAL = 150;
  const KEYBOARD_REALIGN_MAX_PASSES = 4;
  const KEYBOARD_SETTLE_FRAME_LIMIT = 60;
  // Android: frames an issued alignment scroll may sit still before it counts as canceled and
  // is re-issued, and how many times it is re-issued before alignment gives up on it.
  const KEYBOARD_SCROLL_STALL_FRAMES = 3;
  const KEYBOARD_SCROLL_MAX_REISSUES = 3;
  const INPUT_TAP_MOVE_THRESHOLD = 10;
  const INPUT_TAP_HIT_SLOP = 16;
  const KEYBOARD_INPUT_TYPES = new Set([
    'email',
    'number',
    'password',
    'search',
    'tel',
    'text',
    'url',
  ]);

  interface ScrollAdjustment {
    readonly element: HTMLElement;
    readonly overflowAnchor: string;
    readonly paddingBottom: string;
    readonly scrollPaddingBottom: string;
    readonly computedPaddingBottom: number;
    readonly computedScrollPaddingBottom: number;
  }

  interface KeyboardVisualViewport {
    readonly top: number;
    readonly bottom: number;
    readonly resizing: boolean;
  }

  interface KeyboardTouchTarget {
    readonly focusTarget: HTMLElement;
    readonly clickTarget: HTMLElement;
  }

  const KEYBOARD_TAP_BLOCKED = Symbol('KeyboardTapBlocked');

  function isKeyboardInputElement(element: HTMLElement): boolean {
    if (element.isContentEditable) {
      return true;
    }

    const win = ownerWindow(element);

    if (
      element instanceof win.HTMLTextAreaElement ||
      (element instanceof win.HTMLInputElement && KEYBOARD_INPUT_TYPES.has(element.type))
    ) {
      return !element.matches(':disabled');
    }

    return false;
  }

  function getContentEditableHost(element: HTMLElement): HTMLElement {
    let host = element;
    while (host.parentElement?.isContentEditable) {
      host = host.parentElement;
    }
    return host;
  }

  function resolveKeyboardInputTarget(target: EventTarget | null): HTMLElement | null {
    if (!isHTMLElement(target)) {
      return null;
    }

    if (isKeyboardInputElement(target)) {
      return target.isContentEditable ? getContentEditableHost(target) : target;
    }

    const label = closest(target, 'label') as HTMLLabelElement | null;
    const control = label?.control ?? null;

    return isHTMLElement(control) && isKeyboardInputElement(control) ? control : null;
  }

  function resolveKeyboardTouchTarget(target: EventTarget | null): KeyboardTouchTarget | null {
    if (!isHTMLElement(target)) {
      return null;
    }

    const focusTarget = resolveKeyboardInputTarget(target);
    if (!focusTarget) {
      return null;
    }

    return {
      focusTarget,
      clickTarget: target,
    };
  }

  function resolveKeyboardTouchTargetFromPoint(
    root: Node,
    clientX: number,
    clientY: number,
  ): KeyboardTouchTarget | typeof KEYBOARD_TAP_BLOCKED | null {
    const exactTarget = getElementAtPoint(root, clientX, clientY);
    const exactKeyboardTarget = resolveKeyboardTouchTarget(exactTarget);
    if (exactKeyboardTarget) {
      return exactKeyboardTarget;
    }

    if (isInteractiveElement(exactTarget) || closest(exactTarget, 'label') != null) {
      return KEYBOARD_TAP_BLOCKED;
    }

    for (const [offsetX, offsetY] of [
      [0, INPUT_TAP_HIT_SLOP],
      [0, -INPUT_TAP_HIT_SLOP],
      [INPUT_TAP_HIT_SLOP, 0],
      [-INPUT_TAP_HIT_SLOP, 0],
    ] as const) {
      const keyboardTarget = resolveKeyboardInputTarget(
        getElementAtPoint(root, clientX + offsetX, clientY + offsetY),
      );

      if (keyboardTarget) {
        return {
          focusTarget: keyboardTarget,
          clickTarget: keyboardTarget,
        };
      }
    }

    return null;
  }

  function dispatchKeyboardClick(
    target: HTMLElement,
    touch: Pick<Touch, 'clientX' | 'clientY'>,
  ): void {
    const win = ownerWindow(target);
    const ClickEvent = win.PointerEvent ?? win.MouseEvent;

    target.dispatchEvent(
      new ClickEvent('click', {
        bubbles: true,
        cancelable: true,
        clientX: touch.clientX,
        clientY: touch.clientY,
        detail: 1,
        view: win,
      }),
    );
  }

  function overrideGeometryDuringFocus(target: HTMLElement, translateY: number): () => void {
    const previousOpacity = target.style.opacity;
    const previousTransform = target.style.transform;
    const previousTransition = target.style.transition;

    target.style.transition = 'none';
    target.style.opacity = '0';
    target.style.transform = `translateY(${translateY}px)`;

    return () => {
      target.style.opacity = previousOpacity;
      target.style.transform = previousTransform;
      target.style.transition = previousTransition;
    };
  }

  function focusKeyboardInputWithoutPageScroll(target: HTMLElement): void {
    const wasFocused = activeElement(ownerDocument(target)) === target;
    const restoreStyles = overrideGeometryDuringFocus(target, -2000);
    try {
      if (wasFocused) {
        target.blur();
      }
      target.focus({ preventScroll: true });
    } finally {
      restoreStyles();
    }
  }

  function findKeyboardScrollTarget(target: HTMLElement, root: HTMLElement): HTMLElement | null {
    const scrollStart = getParentNode(target);
    return (
      findScrollableTouchTarget(scrollStart, root, 'vertical') ??
      findScrollableTouchTarget(scrollStart, root, 'vertical', true)
    );
  }

  let { children }: DrawerVirtualKeyboardProviderProps = $props();

  const store = useDialogRootContext();

  const nestedDrawerOpen = $derived(store.nestedOpenDialogCount > 0);

  let pendingKeyboardFocusMoved = false;
  let keyboardTouchStart: { x: number; y: number } | null = null;
  let focusedKeyboardTarget: HTMLElement | null = null;
  let keyboardScrollAdjustment: ScrollAdjustment | null = null;
  let programmaticKeyboardFocus = false;
  let getKeyboardViewportFn: (() => KeyboardVisualViewport | null) | null = null;
  const keyboardFocusFrame = createAnimationFrame();
  const keyboardRealignTimeout = createTimeout();

  function restoreKeyboardScrollAdjustment(): void {
    const adjustment = keyboardScrollAdjustment;
    if (!adjustment) {
      return;
    }
    adjustment.element.style.overflowAnchor = adjustment.overflowAnchor;
    adjustment.element.style.paddingBottom = adjustment.paddingBottom;
    adjustment.element.style.scrollPaddingBottom = adjustment.scrollPaddingBottom;
    keyboardScrollAdjustment = null;
  }

  function setKeyboardScrollSlack(element: HTMLElement, slack: number): void {
    const roundedSlack = Math.max(0, Math.ceil(slack));
    let adjustment = keyboardScrollAdjustment;

    if (roundedSlack === 0) {
      restoreKeyboardScrollAdjustment();
      return;
    }

    if (adjustment && (!adjustment.element.isConnected || adjustment.element !== element)) {
      restoreKeyboardScrollAdjustment();
      adjustment = null;
    }

    if (!adjustment) {
      const styles = getComputedStyle(element);
      adjustment = {
        element,
        overflowAnchor: element.style.overflowAnchor,
        paddingBottom: element.style.paddingBottom,
        scrollPaddingBottom: element.style.scrollPaddingBottom,
        computedPaddingBottom: Number.parseFloat(styles.paddingBottom) || 0,
        computedScrollPaddingBottom: Number.parseFloat(styles.scrollPaddingBottom) || 0,
      };
      keyboardScrollAdjustment = adjustment;
    }

    element.style.overflowAnchor = 'none';
    element.style.paddingBottom = `${
      roundedSlack + Math.max(adjustment.computedPaddingBottom, KEYBOARD_VISIBILITY_MARGIN)
    }px`;
    element.style.scrollPaddingBottom = `${
      adjustment.computedScrollPaddingBottom + KEYBOARD_VISIBILITY_MARGIN
    }px`;
  }

  function animateKeyboardScroll(element: HTMLElement, scrollTop: number): void {
    const win = ownerWindow(element);
    const behavior: 'auto' | 'smooth' = win.matchMedia?.('(prefers-reduced-motion: reduce)')
      ?.matches
      ? 'auto'
      : 'smooth';

    element.scrollTo({ top: scrollTop, behavior });
  }

  function resetTouchTrackingState(): void {
    pendingKeyboardFocusMoved = false;
    keyboardTouchStart = null;
  }

  $effect(() => {
    const mounted = store.mounted;
    const open = store.open;
    const modal = store.modal;
    const currentNestedDrawerOpen = nestedDrawerOpen;
    const rootElement = store.viewportElement;

    if (!mounted || !open) {
      focusedKeyboardTarget = null;
      restoreKeyboardScrollAdjustment();
      keyboardFocusFrame.cancel();
      return undefined;
    }

    if (!rootElement) {
      restoreKeyboardScrollAdjustment();
      return undefined;
    }

    const doc = ownerDocument(rootElement);
    const win = ownerWindow(rootElement);
    const visualViewport = win.visualViewport;

    let keyboardScrollElement: HTMLElement | null = null;
    let keyboardScrollDestination = 0;
    let keyboardScrollChecks = 0;
    let keyboardScrollObserved = -1;
    let keyboardScrollStalledFrames = 0;
    let keyboardScrollReissues = 0;
    // Visual viewport height last seen while the keyboard overlapped the layout viewport.
    let keyboardVisualHeight = -1;
    // Android: tallest layout viewport height seen at the current width.
    let tallestLayoutHeight = win.innerHeight;
    let layoutWidth = win.innerWidth;
    let smallViewportProbe: HTMLElement | null = null;

    const getKeyboardViewport = (): KeyboardVisualViewport | null => {
      if (!visualViewport || visualViewport.scale !== 1) {
        return null;
      }

      const layoutHeight = win.innerHeight;
      const visualHeight = visualViewport.height;

      // A keyboard that resizes the layout viewport (`interactive-widget=resizes-content`,
      // resizing WebViews) shrinks both heights together, so no overlap is ever seen; detect
      // it as a drop from the tallest layout viewport instead. Android only: iOS Safari's
      // toolbar changes the layout viewport height by about as much.
      let layoutShrunk = false;
      if (platform.os.android) {
        if (win.innerWidth !== layoutWidth) {
          layoutWidth = win.innerWidth;
          tallestLayoutHeight = layoutHeight;
        }
        tallestLayoutHeight = Math.max(tallestLayoutHeight, layoutHeight);
        layoutShrunk = tallestLayoutHeight - layoutHeight > KEYBOARD_RESIZE_THRESHOLD;
      }

      if (layoutHeight - visualHeight > KEYBOARD_RESIZE_THRESHOLD || layoutShrunk) {
        keyboardVisualHeight = visualHeight;
      } else if (Math.abs(visualHeight - keyboardVisualHeight) > KEYBOARD_RESIZE_THRESHOLD) {
        keyboardVisualHeight = -1;
        return null;
      }

      if (!smallViewportProbe) {
        smallViewportProbe = doc.createElement('div');
        smallViewportProbe.style.cssText = 'position:fixed;top:0;height:100svh;visibility:hidden';
        doc.body.appendChild(smallViewportProbe);
      }

      const layoutFollowsKeyboard =
        smallViewportProbe.offsetHeight - visualHeight <= KEYBOARD_RESIZE_THRESHOLD;
      const top = Math.max(0, visualViewport.offsetTop);

      return {
        top,
        bottom: layoutFollowsKeyboard ? layoutHeight : Math.min(layoutHeight, top + visualHeight),
        resizing: layoutFollowsKeyboard && Math.abs(layoutHeight - visualHeight) >= 1,
      };
    };

    getKeyboardViewportFn = getKeyboardViewport;

    const setDrawerKeyboardInset = (inset: number) => {
      rootElement.style.setProperty(
        DRAWER_KEYBOARD_INSET_VAR,
        `${Math.max(0, Math.ceil(inset))}px`,
      );
    };

    const baseScrollX = win.scrollX;
    const baseScrollY = win.scrollY;

    const restoreWindowScroll = (): boolean => {
      if (
        modal !== true ||
        currentNestedDrawerOpen ||
        !focusedKeyboardTarget ||
        (win.scrollX === baseScrollX && win.scrollY === baseScrollY) ||
        getKeyboardViewport() == null
      ) {
        return false;
      }

      win.scrollTo({ left: baseScrollX, top: baseScrollY, behavior: 'instant' });
      return true;
    };

    let restorePreemptedFocus: (() => void) | null = null;

    const consumePreemptedFocus = () => {
      restorePreemptedFocus?.();
      restorePreemptedFocus = null;
    };

    const preemptFocusReveal = (target: HTMLElement, keyboardViewport: KeyboardVisualViewport) => {
      consumePreemptedFocus();
      const rect = target.getBoundingClientRect();
      restorePreemptedFocus = overrideGeometryDuringFocus(
        target,
        (keyboardViewport.top + keyboardViewport.bottom - rect.top - rect.bottom) / 2,
      );
    };

    const alignFocusedKeyboardTarget = () => {
      consumePreemptedFocus();

      const target = focusedKeyboardTarget;
      if (currentNestedDrawerOpen || !target || !contains(rootElement, target)) {
        setDrawerKeyboardInset(0);
        restoreKeyboardScrollAdjustment();
        return;
      }

      restoreWindowScroll();

      const keyboardViewport = getKeyboardViewport();
      if (!keyboardViewport) {
        setDrawerKeyboardInset(0);
        restoreKeyboardScrollAdjustment();
        return;
      }

      setDrawerKeyboardInset(win.innerHeight - keyboardViewport.bottom);

      const scrollTarget = findKeyboardScrollTarget(target, rootElement);
      if (!scrollTarget) {
        restoreKeyboardScrollAdjustment();
        return;
      }

      const scrollTargetRect = scrollTarget.getBoundingClientRect();
      const clippedBottom = Math.min(scrollTargetRect.bottom, keyboardViewport.bottom);
      // A sub-pixel overlap is rounding, not the keyboard covering anything.
      const overlap = scrollTargetRect.bottom - keyboardViewport.bottom;
      setKeyboardScrollSlack(scrollTarget, overlap > 1 ? overlap : 0);

      const maxScrollTop = Math.max(0, scrollTarget.scrollHeight - scrollTarget.clientHeight);
      if (maxScrollTop <= 0) {
        return;
      }

      const clippedTop = Math.max(scrollTargetRect.top, keyboardViewport.top);
      const visibleTop = clippedTop + KEYBOARD_VISIBILITY_MARGIN;
      const visibleBottom = clippedBottom - KEYBOARD_VISIBILITY_MARGIN;
      if (visibleBottom <= visibleTop) {
        return;
      }

      // The field is centered in the visible band, matching iOS. Android scroll views instead
      // reveal a covered field by the minimum distance and leave a visible one in place;
      // centering there re-scrolls on every focus move and every IME suggestion-strip toggle,
      // which older Chrome turns into overshoot and pull-back against its own viewport pan.
      const android = platform.os.android;
      const targetRect = target.getBoundingClientRect();
      let offset = (targetRect.top + targetRect.bottom - visibleTop - visibleBottom) / 2;
      if (android) {
        // The margin shrinks to the slack a tall field leaves so revealing it never pushes
        // its far edge out of view.
        const margin = clamp(
          (clippedBottom - clippedTop - targetRect.height) / 2,
          0,
          KEYBOARD_VISIBILITY_MARGIN,
        );
        offset = 0;
        if (targetRect.top < clippedTop) {
          offset = targetRect.top - clippedTop - margin;
        } else if (targetRect.bottom > clippedBottom) {
          // A field taller than the visible band aligns its top.
          offset = Math.min(
            targetRect.bottom - clippedBottom + margin,
            targetRect.top - clippedTop - margin,
          );
        }
      }
      const destination = Math.round(clamp(scrollTarget.scrollTop + offset, 0, maxScrollTop));

      if (android && Math.abs(scrollTarget.scrollTop - destination) <= 1) {
        keyboardScrollElement = null;
        return;
      }

      // WebKit restarts a smooth scroll re-issued while the layout viewport resizes.
      const settled =
        keyboardScrollElement === scrollTarget &&
        !keyboardViewport.resizing &&
        Math.abs(keyboardScrollDestination - destination) <= 1;

      if (!settled) {
        const checks = keyboardScrollElement === scrollTarget ? keyboardScrollChecks + 1 : 1;
        keyboardScrollElement = scrollTarget;
        keyboardScrollDestination = destination;
        keyboardScrollChecks = checks;
        keyboardScrollObserved = -1;
        keyboardScrollReissues = 0;
        if (checks <= KEYBOARD_SETTLE_FRAME_LIMIT) {
          keyboardFocusFrame.request(alignFocusedKeyboardTarget);
          return;
        }
      } else if (keyboardScrollObserved >= 0) {
        const current = scrollTarget.scrollTop;
        if (!android) {
          if (Math.abs(current - destination) <= 1) {
            return;
          }
          if (current !== keyboardScrollObserved) {
            keyboardScrollObserved = current;
            return;
          }
        } else {
          // Chrome cancels it the same way when its focused-editable reveal lands after a
          // native focus move. Watch it every frame so a stall is re-issued within a few
          // frames instead of on the next delayed pass, ~300ms later.
          if (current !== keyboardScrollObserved) {
            keyboardScrollObserved = current;
            keyboardScrollStalledFrames = 0;
            keyboardFocusFrame.request(alignFocusedKeyboardTarget);
            return;
          }
          keyboardScrollStalledFrames += 1;
          if (keyboardScrollStalledFrames < KEYBOARD_SCROLL_STALL_FRAMES) {
            keyboardFocusFrame.request(alignFocusedKeyboardTarget);
            return;
          }
          if (keyboardScrollReissues >= KEYBOARD_SCROLL_MAX_REISSUES) {
            return;
          }
          keyboardScrollReissues += 1;
        }
      }

      keyboardScrollElement = scrollTarget;
      keyboardScrollDestination = destination;
      keyboardScrollChecks = 0;
      keyboardScrollObserved = scrollTarget.scrollTop;
      keyboardScrollStalledFrames = 0;
      animateKeyboardScroll(scrollTarget, destination);
      if (android) {
        keyboardFocusFrame.request(alignFocusedKeyboardTarget);
      }
    };

    const scheduleKeyboardFocusAlignment = () => {
      keyboardFocusFrame.request(alignFocusedKeyboardTarget);
    };

    const scheduleDelayedKeyboardRealign = () => {
      let remainingPasses = KEYBOARD_REALIGN_MAX_PASSES;
      const realign = () => {
        alignFocusedKeyboardTarget();
        remainingPasses -= 1;
        if (remainingPasses > 0) {
          keyboardRealignTimeout.start(KEYBOARD_REALIGN_INTERVAL, realign);
        }
      };
      keyboardRealignTimeout.start(KEYBOARD_REALIGN_INTERVAL, realign);
    };

    const releaseFocusedKeyboardTarget = () => {
      focusedKeyboardTarget = null;
      keyboardVisualHeight = -1;
      keyboardRealignTimeout.clear();
      scheduleKeyboardFocusAlignment();
    };

    const captureFocusedKeyboardTarget = (eventTarget: EventTarget | null): boolean => {
      if (currentNestedDrawerOpen) {
        return false;
      }

      const target = resolveKeyboardInputTarget(eventTarget);
      if (!target || !contains(rootElement, target)) {
        return false;
      }

      if (focusedKeyboardTarget !== target) {
        keyboardScrollElement = null;
      }
      focusedKeyboardTarget = target;
      return true;
    };

    const handleFocus = (event: FocusEvent) => {
      const target = focusedKeyboardTarget;
      if (restorePreemptedFocus && target && target === getTarget(event)) {
        target.focus({ preventScroll: true });
      }
    };

    const handleFocusIn = (event: FocusEvent) => {
      programmaticKeyboardFocus = false;
      consumePreemptedFocus();

      if (!captureFocusedKeyboardTarget(getTarget(event))) {
        releaseFocusedKeyboardTarget();
        return;
      }

      if (getKeyboardViewport() != null) {
        scheduleDelayedKeyboardRealign();
      }

      scheduleKeyboardFocusAlignment();
    };

    const handleFocusOut = (event: FocusEvent) => {
      if (programmaticKeyboardFocus) {
        return;
      }

      if (captureFocusedKeyboardTarget(event.relatedTarget)) {
        const target = focusedKeyboardTarget;
        const keyboardViewport = getKeyboardViewport();
        if (target && keyboardViewport) {
          preemptFocusReveal(target, keyboardViewport);
        }
        scheduleKeyboardFocusAlignment();
        return;
      }

      releaseFocusedKeyboardTarget();
    };

    const handleViewportUpdate = () => {
      if (focusedKeyboardTarget || captureFocusedKeyboardTarget(activeElement(doc))) {
        scheduleKeyboardFocusAlignment();
      }
    };

    const cleanupListeners: Array<() => void> = [];

    if (visualViewport) {
      cleanupListeners.push(
        addEventListener(visualViewport, 'resize', handleViewportUpdate),
        addEventListener(visualViewport, 'scroll', handleViewportUpdate),
        addEventListener(win, 'resize', handleViewportUpdate),
      );
    }

    const handleWindowScroll = () => {
      if (restoreWindowScroll()) {
        scheduleKeyboardFocusAlignment();
      }
    };

    const cancelKeyboardRealignOnPointerDown = () => {
      if (focusedKeyboardTarget) {
        keyboardFocusFrame.cancel();
      }
      keyboardRealignTimeout.clear();
      keyboardScrollElement = null;
    };

    cleanupListeners.push(
      addEventListener(doc, 'focus', handleFocus, true),
      addEventListener(doc, 'focusin', handleFocusIn, true),
      addEventListener(doc, 'focusout', handleFocusOut, true),
      addEventListener(win, 'scroll', handleWindowScroll),
      addEventListener(doc, 'pointerdown', cancelKeyboardRealignOnPointerDown, true),
    );

    if (captureFocusedKeyboardTarget(activeElement(doc))) {
      scheduleKeyboardFocusAlignment();
    }

    return () => {
      cleanupListeners.forEach((cleanup) => cleanup());
      consumePreemptedFocus();
      focusedKeyboardTarget = null;
      restoreKeyboardScrollAdjustment();
      keyboardFocusFrame.cancel();
      keyboardRealignTimeout.clear();
      getKeyboardViewportFn = null;
      smallViewportProbe?.remove();
      rootElement.style.removeProperty(DRAWER_KEYBOARD_INSET_VAR);
    };
  });

  function onTouchStart(event: TouchEvent): void {
    const touch = event.touches[0];
    if (!touch) {
      return;
    }
    pendingKeyboardFocusMoved = false;
    keyboardTouchStart = { x: touch.clientX, y: touch.clientY };
  }

  function onTouchMove(event: TouchEvent): void {
    const touch = event.touches[0];
    const touchStart = keyboardTouchStart;

    if (!touch || !touchStart || pendingKeyboardFocusMoved) {
      return;
    }

    if (
      Math.abs(touch.clientX - touchStart.x) > INPUT_TAP_MOVE_THRESHOLD ||
      Math.abs(touch.clientY - touchStart.y) > INPUT_TAP_MOVE_THRESHOLD
    ) {
      pendingKeyboardFocusMoved = true;
    }
  }

  // Focuses the keyboard input under a tap synchronously, so iOS opens the software keyboard.
  function focusTappedKeyboardInput(event: TouchEvent): void {
    const rootElement = store.viewportElement;
    if (
      !store.open ||
      !store.mounted ||
      nestedDrawerOpen ||
      !rootElement ||
      !keyboardTouchStart ||
      pendingKeyboardFocusMoved
    ) {
      return;
    }

    const touch = event.changedTouches[0] ?? event.touches[0];
    const root = rootElement.getRootNode();
    const nativeEventTarget = getTarget(event);
    const pointTarget = touch
      ? resolveKeyboardTouchTargetFromPoint(root, touch.clientX, touch.clientY)
      : null;

    // The lift point landed on another interactive/label element; let its native tap
    // through instead of stealing it for the touchstart input.
    if (pointTarget === KEYBOARD_TAP_BLOCKED) {
      return;
    }

    const keyboardTarget = touch && (pointTarget ?? resolveKeyboardTouchTarget(nativeEventTarget));

    if (
      !keyboardTarget ||
      !contains(rootElement, keyboardTarget.focusTarget) ||
      !contains(rootElement, keyboardTarget.clickTarget)
    ) {
      return;
    }

    const { clickTarget: keyboardClickTarget, focusTarget: keyboardFocusTarget } = keyboardTarget;
    const win = ownerWindow(keyboardFocusTarget);

    // While pinch-zoomed, keyboard alignment is suspended; let native behavior
    // handle focus and caret placement instead of blurring and re-focusing.
    if (win.visualViewport && win.visualViewport.scale !== 1) {
      return;
    }

    // Already focused with the keyboard up: let the native tap through so it can
    // reposition the caret, rather than blurring and re-focusing the same input.
    // Android re-shows a dismissed keyboard on a native tap, so always let it through there.
    if (
      activeElement(ownerDocument(keyboardFocusTarget)) === keyboardFocusTarget &&
      (platform.os.android || !win.visualViewport || getKeyboardViewportFn?.() != null)
    ) {
      return;
    }

    // iOS only opens the software keyboard when focus happens synchronously
    // inside the touch gesture. The flag suppresses the `focusout` handling the
    // intermediate blur would otherwise trigger, so it doesn't measure the input
    // while its geometry is overridden off-screen. It is cleared by the
    // `focusin` that lands, so only that blur is suppressed; the `finally` is the
    // backstop for a target that never takes focus.
    event.preventDefault();
    programmaticKeyboardFocus = true;
    try {
      focusKeyboardInputWithoutPageScroll(keyboardFocusTarget);
    } finally {
      programmaticKeyboardFocus = false;
    }
    // Preventing the touchend default also suppresses the compatibility mouse
    // events, including `click`; redispatch an untrusted replacement on the
    // original tap target so click handlers still run with the tap coordinates.
    dispatchKeyboardClick(keyboardClickTarget, touch);
    // Refocus the now-focused input without blurring or undoing a consumer's focus change:
    // - iOS 27 doesn't show the keyboard when focus moves to an input after the user
    //   dismissed it natively (e.g. by tapping the browser UI), leaving every tap dead; a
    //   refocus of the already-focused input brings it back.
    // - Label activation refocuses its control without preventScroll, and while the
    //   keyboard is opening WebKit replaces the pending focus options; this restores them.
    if (activeElement(ownerDocument(keyboardFocusTarget)) === keyboardFocusTarget) {
      keyboardFocusTarget.focus({ preventScroll: true });
    }
  }

  function onTouchEnd(event: TouchEvent): void {
    focusTappedKeyboardInput(event);
    resetTouchTrackingState();
  }

  setDrawerVirtualKeyboardContext({
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    onTouchCancel: resetTouchTrackingState,
  });
</script>

{@render children?.()}
