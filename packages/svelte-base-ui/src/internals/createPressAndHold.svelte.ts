import { addEventListener } from '../utils/addEventListener.js';
import { ownerWindow } from '../utils/owner.js';
import { Timeout } from '../utils/timeout.svelte.js';
import { Interval } from '../utils/interval.svelte.js';

const DEFAULT_TICK_DELAY = 60;
const DEFAULT_START_DELAY = 400;
const DEFAULT_SCROLL_DISTANCE = 8;
const TOUCH_TIMEOUT = 50;
const MAX_POINTER_MOVES_AFTER_TOUCH = 3;

export function isTouchLikePointerType(pointerType: string): boolean {
  return pointerType === 'touch' || pointerType === 'pen';
}

export interface CreatePressAndHoldOptions {
  disabled: () => boolean;
  tick: (triggerEvent?: Event) => boolean;
  onStop?: ((nativeEvent: PointerEvent) => void) | undefined;
  tickDelay?: number | undefined;
  startDelay?: number | undefined;
  scrollDistance?: number | undefined;
  getElement: () => HTMLElement | null;
}

export function createPressAndHold(options: CreatePressAndHoldOptions) {
  const tickDelay = options.tickDelay ?? DEFAULT_TICK_DELAY;
  const startDelay = options.startDelay ?? DEFAULT_START_DELAY;
  const scrollDistance = options.scrollDistance ?? DEFAULT_SCROLL_DISTANCE;

  const startTickTimeout = Timeout.create();
  const tickInterval = Interval.create();
  const intentionalTouchCheckTimeout = Timeout.create();

  let isPressed = false;
  let movesAfterTouch = 0;
  let downCoords = { x: 0, y: 0 };
  let isTouchingButton = false;
  let ignoreClick = false;
  let pointerType = '';
  let unsubscribeContextMenu: (() => void) | null = null;
  let unsubscribePointerUp: (() => void) | null = null;

  function stopAutoChange(): void {
    intentionalTouchCheckTimeout.clear();
    startTickTimeout.clear();
    tickInterval.clear();
    unsubscribeContextMenu?.();
    unsubscribeContextMenu = null;
    movesAfterTouch = 0;
  }

  function startAutoChange(triggerEvent?: Event): void {
    stopAutoChange();

    const element = options.getElement();
    if (!element) {
      return;
    }

    const win = ownerWindow(element);

    unsubscribeContextMenu = addEventListener(win, 'contextmenu', (e) => {
      e.preventDefault();
    });

    unsubscribePointerUp?.();
    unsubscribePointerUp = addEventListener(
      win,
      'pointerup',
      (event) => {
        unsubscribePointerUp = null;
        isPressed = false;
        stopAutoChange();
        options.onStop?.(event);
      },
      { once: true },
    );

    if (!options.tick(triggerEvent)) {
      stopAutoChange();
      return;
    }

    startTickTimeout.start(startDelay, () => {
      tickInterval.start(tickDelay, () => {
        if (!options.tick(triggerEvent)) {
          stopAutoChange();
        }
      });
    });
  }

  $effect(() => () => {
    stopAutoChange();
    unsubscribePointerUp?.();
    unsubscribePointerUp = null;
  });

  $effect.pre(() => {
    if (options.disabled()) {
      isPressed = false;
      isTouchingButton = false;
      pointerType = '';
      stopAutoChange();
    }
  });

  const pointerHandlers = {
    ontouchstart(): void {
      isTouchingButton = true;
    },
    ontouchend(): void {
      isTouchingButton = false;
    },
    onpointerdown(event: PointerEvent): void {
      if (event.defaultPrevented || event.button !== 0 || options.disabled()) {
        return;
      }

      pointerType = event.pointerType;
      ignoreClick = false;
      isPressed = true;
      downCoords = { x: event.clientX, y: event.clientY };

      if (!isTouchLikePointerType(event.pointerType)) {
        event.preventDefault();
        startAutoChange(event);
      } else {
        intentionalTouchCheckTimeout.start(TOUCH_TIMEOUT, () => {
          const moves = movesAfterTouch;
          movesAfterTouch = 0;
          if (isPressed && moves < MAX_POINTER_MOVES_AFTER_TOUCH) {
            startAutoChange(event);
            ignoreClick = true;
          } else {
            ignoreClick = false;
            stopAutoChange();
          }
        });
      }
    },
    onpointerup(event: PointerEvent): void {
      if (isTouchLikePointerType(event.pointerType)) {
        isPressed = false;
      }
    },
    onpointermove(event: PointerEvent): void {
      if (options.disabled() || !isTouchLikePointerType(event.pointerType) || !isPressed) {
        return;
      }
      movesAfterTouch += 1;
      const dx = downCoords.x - event.clientX;
      const dy = downCoords.y - event.clientY;
      if (dx * dx + dy * dy > scrollDistance * scrollDistance) {
        stopAutoChange();
      }
    },
    onmouseenter(event: MouseEvent): void {
      if (
        event.defaultPrevented ||
        options.disabled() ||
        !isPressed ||
        isTouchingButton ||
        isTouchLikePointerType(pointerType)
      ) {
        return;
      }
      startAutoChange(event);
    },
    onmouseleave(): void {
      if (isTouchingButton) {
        return;
      }
      stopAutoChange();
    },
    onmouseup(): void {
      if (isTouchingButton) {
        return;
      }
      stopAutoChange();
    },
  };

  function shouldSkipClick(event: MouseEvent): boolean {
    if (event.defaultPrevented) {
      return true;
    }
    if (isTouchLikePointerType(pointerType)) {
      return ignoreClick;
    }
    return event.detail !== 0;
  }

  return {
    pointerHandlers,
    shouldSkipClick,
  };
}
