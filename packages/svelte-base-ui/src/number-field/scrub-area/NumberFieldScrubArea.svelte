<script lang="ts">
  import { flushSync, untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createGenericEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { ownerDocument, ownerWindow } from '../../utils/owner.js';
  import { platform } from '../../utils/platform/index.js';
  import { addEventListener } from '../../utils/addEventListener.js';
  import { mergeCleanups } from '../../utils/mergeCleanups.js';
  import { Timeout } from '../../utils/timeout.svelte.js';
  import { getTarget } from '../../floating/utils/element.js';
  import {
    numberFieldStateAttributesMapping,
    useNumberFieldContext,
  } from '../NumberFieldContext.svelte.js';
  import { getViewportRect } from '../utils/getViewportRect.js';
  import { setNumberFieldScrubAreaContext } from './NumberFieldScrubAreaContext.svelte.js';
  import type { NumberFieldScrubAreaProps } from '../types.js';

  let {
    direction = 'horizontal',
    pixelSensitivity = 2,
    teleportDistance,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: NumberFieldScrubAreaProps = $props();

  const nf = useNumberFieldContext();

  let scrubEl = $state.raw<HTMLElement | null>(null);
  const scrubAreaCursorRef: { current: HTMLSpanElement | null } = { current: null };

  let isScrubbingRef = false;
  let didMoveRef = false;
  let pointerDownTargetRef: EventTarget | null = null;
  let nativeClickReceivedRef = false;
  let virtualCursorCoords = { x: 0, y: 0 };

  const exitPointerLockTimeout = Timeout.create();
  const syntheticClickTimeout = Timeout.create();

  let isTouchInput = $state(false);
  let isPointerLockDenied = $state(false);
  let isScrubbing = $state(false);

  function updateCursorTransform(virtualCursor: HTMLSpanElement, x: number, y: number): void {
    const scale = ownerWindow(virtualCursor).visualViewport?.scale ?? 1;
    virtualCursor.style.transform = `translate3d(${x}px,${y}px,0) scale(${1 / scale})`;
  }

  function onScrub({ movementX, movementY }: PointerEvent): void {
    const virtualCursor = scrubAreaCursorRef.current;
    const scrubAreaEl = scrubEl;

    if (!virtualCursor || !scrubAreaEl) {
      return;
    }

    const rect = getViewportRect(teleportDistance, scrubAreaEl);
    const coords = virtualCursorCoords;

    const wrap = (coord: number, halfSize: number, low: number, high: number) => {
      if (coord + halfSize < low) {
        return high - halfSize;
      }
      if (coord + halfSize > high) {
        return low - halfSize;
      }
      return coord;
    };

    const newCoords = {
      x: wrap(
        Math.round(coords.x + movementX),
        virtualCursor.offsetWidth / 2,
        rect.left,
        rect.right,
      ),
      y: wrap(
        Math.round(coords.y + movementY),
        virtualCursor.offsetHeight / 2,
        rect.top,
        rect.bottom,
      ),
    };

    virtualCursorCoords = newCoords;
    updateCursorTransform(virtualCursor, newCoords.x, newCoords.y);
  }

  function onScrubbingChange(scrubbingValue: boolean, { clientX, clientY }: PointerEvent): void {
    flushSync(() => {
      isScrubbing = scrubbingValue;
      nf.setIsScrubbing(scrubbingValue);
    });

    const virtualCursor = scrubAreaCursorRef.current;
    if (!virtualCursor || !scrubbingValue) {
      return;
    }

    const initialCoords = {
      x: clientX - virtualCursor.offsetWidth / 2,
      y: clientY - virtualCursor.offsetHeight / 2,
    };

    virtualCursorCoords = initialCoords;
    updateCursorTransform(virtualCursor, initialCoords.x, initialCoords.y);
  }

  // Register global scrubbing listeners only while actively scrubbing
  $effect(() => {
    const anchor = nf.inputElement ?? scrubEl;
    if (!anchor || nf.disabled || nf.readOnly || !isScrubbing) {
      return undefined;
    }

    let cumulativeDelta = 0;

    function handleScrubPointerUp(event: PointerEvent): void {
      // Stop scrubbing immediately on release so pointermove events arriving during
      // Firefox's 20ms pointer-lock exit delay cannot scrub or suppress the click.
      isScrubbingRef = false;

      function handler(): void {
        try {
          ownerDocument(scrubEl).exitPointerLock?.();
        } catch {
          // Ignore errors.
        } finally {
          isScrubbingRef = false;
          onScrubbingChange(false, event);
          nf.onValueCommitted(
            nf.lastChangedValue ?? nf.valueRef.current,
            createGenericEventDetails(REASONS.scrub, event),
          );

          const pointerDownTarget = pointerDownTargetRef;
          const currentAnchor = nf.inputElement ?? scrubEl;
          if (!didMoveRef && pointerDownTarget != null && currentAnchor) {
            const MouseEventConstructor = ownerWindow(currentAnchor).MouseEvent;
            syntheticClickTimeout.start(0, () => {
              if (nativeClickReceivedRef) {
                return;
              }
              pointerDownTarget.dispatchEvent(
                new MouseEventConstructor('click', {
                  bubbles: true,
                  cancelable: true,
                }),
              );
            });
          }

          didMoveRef = false;
          pointerDownTargetRef = null;
        }
      }

      if (platform.engine.gecko) {
        // Firefox needs a small delay here when soft-clicking as the pointer
        // lock will not release otherwise.
        exitPointerLockTimeout.start(20, handler);
      } else {
        handler();
      }
    }

    function handleScrubPointerMove(event: PointerEvent): void {
      if (!isScrubbingRef) {
        return;
      }

      event.preventDefault();
      onScrub(event);

      const { movementX, movementY } = event;
      cumulativeDelta += direction === 'vertical' ? movementY : movementX;

      if (Math.abs(cumulativeDelta) >= pixelSensitivity) {
        cumulativeDelta = 0;
        didMoveRef = true;
        const dValue = direction === 'vertical' ? -movementY : movementX;
        const rawAmount = dValue * nf.getStepAmount(event);

        if (rawAmount !== 0) {
          nf.allowInputSync = true;
          const stepDirection = rawAmount >= 0 ? 1 : -1;
          nf.incrementValue({
            steps: dValue * stepDirection,
            direction: stepDirection,
            event,
            reason: REASONS.scrub,
          });
        }
      }
    }

    const win = ownerWindow(anchor);
    const unsubscribe = mergeCleanups(
      addEventListener(win, 'pointerup', handleScrubPointerUp, true),
      addEventListener(win, 'pointermove', handleScrubPointerMove, true),
    );

    return () => {
      exitPointerLockTimeout.clear();
      unsubscribe();
    };
  });

  // If the scrub area unmounts mid-scrub, release pointer lock and clear root scrubbing without committing.
  $effect(() => () => {
    if (isScrubbingRef || isScrubbing) {
      isScrubbingRef = false;
      nf.setIsScrubbing(false);
      try {
        ownerDocument(scrubEl).exitPointerLock?.();
      } catch {
        // Ignore errors.
      }
    }
  });

  // Prevent scrolling using single-touch input when scrubbing.
  $effect(() => {
    const element = scrubEl;
    if (!element || nf.disabled || nf.readOnly) {
      return undefined;
    }

    function handleTouchStart(event: TouchEvent): void {
      if (event.touches.length === 1) {
        event.preventDefault();
      }
    }

    return addEventListener(element, 'touchstart', handleTouchStart, { passive: false });
  });

  function onclickcapture(): void {
    nativeClickReceivedRef = true;
  }

  async function onpointerdown(event: PointerEvent): Promise<void> {
    if (event.defaultPrevented || nf.readOnly || event.button !== 0 || nf.disabled) {
      return;
    }

    const isTouch = event.pointerType === 'touch';
    isTouchInput = isTouch;

    if (event.pointerType === 'mouse') {
      event.preventDefault();
      nf.focusInput();
    }

    isScrubbingRef = true;
    didMoveRef = false;
    nativeClickReceivedRef = false;
    syntheticClickTimeout.clear();
    pointerDownTargetRef = getTarget(event);
    onScrubbingChange(true, event);

    // WebKit causes significant layout shift with the native message, so we can't use it.
    if (!isTouch && !platform.engine.webkit) {
      try {
        await ownerDocument(scrubEl).body.requestPointerLock();
        isPointerLockDenied = false;
      } catch {
        isPointerLockDenied = true;
      } finally {
        if (isScrubbingRef) {
          onScrubbingChange(true, event);
        }
      }
    }
  }

  const scrubAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      scrubEl = node;
    });
    return () => {
      untrack(() => {
        if (scrubEl === node) {
          scrubEl = null;
        }
      });
    };
  };

  setNumberFieldScrubAreaContext({
    get isScrubbing() {
      return isScrubbing;
    },
    get isTouchInput() {
      return isTouchInput;
    },
    get isPointerLockDenied() {
      return isPointerLockDenied;
    },
    scrubAreaCursorRef,
  });

  const renderProps = $derived([
    {
      role: 'presentation',
      onclickcapture,
      onpointerdown,
      style: {
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="span"
  {render}
  state={nf.state}
  stateAttributesMapping={numberFieldStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={scrubAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
