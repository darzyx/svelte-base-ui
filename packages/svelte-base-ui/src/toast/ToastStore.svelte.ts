import { ownerDocument } from '../utils/owner.js';
import { Timeout } from '../utils/timeout.svelte.js';
import {
  activeElement,
  contains,
  getTarget,
  matchesFocusVisible as isFocusVisible,
} from '../floating/utils/element.js';
import { generateToastId } from './createToastManager.js';
import type {
  ToastManagerAddOptions,
  ToastManagerPromiseOptions,
  ToastManagerUpdateOptions,
  ToastObject,
} from './types.js';

function returnFocusTo(element: HTMLElement | null): void {
  const doc = ownerDocument(element);
  // `body` can't be focused, so return focus to it by blurring whatever has it.
  if (element === doc.body) {
    (activeElement(doc) as HTMLElement | null)?.blur();
  } else {
    element?.focus({ preventScroll: true });
  }
}

type ToastInternalUpdateOptions<Data extends object> = Partial<
  Omit<ToastObject<Data>, 'id' | 'updateKey'>
>;

export type StoredToast<Data extends object = any> = ToastObject<Data> & { updateKey: number };

export interface ToastMetadata {
  value: StoredToast;
  domIndex: number;
  visibleIndex: number;
  offsetY: number;
}

export interface ToastStoreState {
  toasts: StoredToast[];
  toastMetadata: Map<string, ToastMetadata>;
  hovering: boolean;
  focused: boolean;
  timeout: number;
  limit: number;
  isWindowFocused: boolean;
  viewport: HTMLElement | null;
  prevFocusElement: HTMLElement | null;
}

export type ToastStoreInitialState = Partial<Omit<ToastStoreState, 'toastMetadata'>>;

interface TimerInfo {
  timeout: Timeout;
  /** Timestamp of the last time the timeout started running. */
  start: number;
  /** Full timeout duration, used to restart a timer that elapsed while throttled. */
  delay: number;
  /** Time left before the toast auto-dismisses, excluding any paused time. */
  remaining: number;
}

function resolvePromiseOptions<T, Data extends object>(
  options:
    string | ToastManagerAddOptions<Data> | ((result: T) => string | ToastManagerAddOptions<Data>),
  result?: T,
): ToastManagerAddOptions<Data> {
  const resolvedOptions = typeof options === 'function' ? options(result as T) : options;
  return typeof resolvedOptions === 'string' ? { description: resolvedOptions } : resolvedOptions;
}

function createToastMetadata(toasts: StoredToast[]): Map<string, ToastMetadata> {
  const metadata = new Map<string, ToastMetadata>();
  let visibleIndex = 0;
  let offsetY = 0;

  toasts.forEach((toast, toastIndex) => {
    const isEnding = toast.transitionStatus === 'ending';
    metadata.set(toast.id, {
      value: toast,
      domIndex: toastIndex,
      visibleIndex: isEnding ? -1 : visibleIndex,
      offsetY,
    });

    offsetY += toast.height || 0;

    if (!isEnding) {
      visibleIndex += 1;
    }
  });

  return metadata;
}

function applyLimited(toasts: StoredToast[], limit: number): StoredToast[] {
  let activeIndex = 0;
  return toasts.map((toast) => {
    if (toast.transitionStatus === 'ending') {
      return toast;
    }
    const limited = activeIndex >= limit;
    activeIndex += 1;
    return toast.limited === limited ? toast : { ...toast, limited };
  });
}

export const selectors = {
  toasts: (state: ToastStoreState) => state.toasts,
  isEmpty: (state: ToastStoreState) => state.toasts.length === 0,
  toast: (state: ToastStoreState, id: string) => state.toastMetadata.get(id)?.value,
  toastIndex: (state: ToastStoreState, id: string) => state.toastMetadata.get(id)?.domIndex ?? -1,
  toastOffsetY: (state: ToastStoreState, id: string) => state.toastMetadata.get(id)?.offsetY ?? 0,
  toastVisibleIndex: (state: ToastStoreState, id: string) =>
    state.toastMetadata.get(id)?.visibleIndex ?? -1,
  focused: (state: ToastStoreState) => state.focused,
  expanded: (state: ToastStoreState) => state.hovering || state.focused,
  expandedOrOutOfFocus: (state: ToastStoreState) =>
    state.hovering || state.focused || !state.isWindowFocused,
  prevFocusElement: (state: ToastStoreState) => state.prevFocusElement,
};

export class ToastStore<Data extends object = any> {
  #toasts = $state.raw<StoredToast[]>([]);
  #toastMetadata = $state.raw<Map<string, ToastMetadata>>(new Map());
  #timeout = $state(5000);
  #limit = $state(3);
  #hovering = $state(false);
  #focused = $state(false);
  #isWindowFocused = $state(true);
  #viewport = $state.raw<HTMLElement | null>(null);
  #prevFocusElement = $state.raw<HTMLElement | null>(null);

  #timers = new Map<string, TimerInfo>();
  #areTimersPaused = false;

  /**
   * Whether the provider's effects are torn down (e.g. while hidden/suspended).
   * Timers don't run while suspended, independently of the hover/focus pause in `#areTimersPaused`.
   */
  #areTimersSuspended = false;

  /**
   * The element that held focus before a pointer press moved it into the viewport.
   * Kept out of reactive state because `prevFocusElement` renders the F6 focus guards.
   */
  #pointerFocusOrigin: HTMLElement | null = null;

  constructor(initialState: ToastStoreInitialState = {}) {
    const initialToasts = (initialState.toasts ?? []).map((toast) => ({
      ...toast,
      updateKey: toast.updateKey ?? 0,
    }));
    this.#toasts = initialToasts;
    this.#toastMetadata = createToastMetadata(initialToasts);
    this.#timeout = initialState.timeout ?? 5000;
    this.#limit = initialState.limit ?? 3;
    this.#hovering = initialState.hovering ?? false;
    this.#focused = initialState.focused ?? false;
    this.#isWindowFocused = initialState.isWindowFocused ?? true;
    this.#viewport = initialState.viewport ?? null;
    this.#prevFocusElement = initialState.prevFocusElement ?? null;
  }

  get state(): ToastStoreState {
    return {
      toasts: this.#toasts,
      toastMetadata: this.#toastMetadata,
      hovering: this.#hovering,
      focused: this.#focused,
      timeout: this.#timeout,
      limit: this.#limit,
      isWindowFocused: this.#isWindowFocused,
      viewport: this.#viewport,
      prevFocusElement: this.#prevFocusElement,
    };
  }

  get toasts(): Array<StoredToast<Data>> {
    return this.#toasts as Array<StoredToast<Data>>;
  }

  get isEmpty(): boolean {
    return this.#toasts.length === 0;
  }

  get timeout(): number {
    return this.#timeout;
  }

  get limit(): number {
    return this.#limit;
  }

  get hovering(): boolean {
    return this.#hovering;
  }

  get focused(): boolean {
    return this.#focused;
  }

  get isWindowFocused(): boolean {
    return this.#isWindowFocused;
  }

  get expanded(): boolean {
    return this.#hovering || this.#focused;
  }

  get expandedOrOutOfFocus(): boolean {
    return this.#hovering || this.#focused || !this.#isWindowFocused;
  }

  get viewport(): HTMLElement | null {
    return this.#viewport;
  }

  get prevFocusElement(): HTMLElement | null {
    return this.#prevFocusElement;
  }

  toastIndex(id: string): number {
    return this.#toastMetadata.get(id)?.domIndex ?? -1;
  }

  toastVisibleIndex(id: string): number {
    return this.#toastMetadata.get(id)?.visibleIndex ?? -1;
  }

  toastOffsetY(id: string): number {
    return this.#toastMetadata.get(id)?.offsetY ?? 0;
  }

  set<K extends keyof ToastStoreState>(key: K, value: ToastStoreState[K]): void {
    switch (key) {
      case 'toasts':
        this.#toasts = value as StoredToast[];
        break;
      case 'toastMetadata':
        this.#toastMetadata = value as Map<string, ToastMetadata>;
        break;
      case 'hovering':
        this.#hovering = value as boolean;
        break;
      case 'focused':
        this.#focused = value as boolean;
        break;
      case 'timeout':
        this.#timeout = value as number;
        break;
      case 'limit':
        this.#limit = value as number;
        break;
      case 'isWindowFocused':
        this.#isWindowFocused = value as boolean;
        break;
      case 'viewport':
        this.#viewport = value as HTMLElement | null;
        break;
      case 'prevFocusElement':
        this.#prevFocusElement = value as HTMLElement | null;
        break;
    }
  }

  setViewport = (viewport: HTMLElement | null): void => {
    this.#viewport = viewport;
  };

  setPrevFocusElement(el: HTMLElement | null): void {
    this.#prevFocusElement = el;
  }

  syncProviderProps(timeout: number, limit: number): void {
    const limitChanged = this.#limit !== limit;

    if (this.#timeout === timeout && !limitChanged) {
      return;
    }

    this.#timeout = timeout;
    this.#limit = limit;

    if (limitChanged) {
      const newToasts = applyLimited(this.#toasts, limit);
      this.#toasts = newToasts;
      this.#toastMetadata = createToastMetadata(newToasts);
    }
  }

  disposeEffect = (): (() => void) => {
    // When effects re-run after being torn down while keeping the store alive,
    // resume the timers with their remaining time unless an interaction pauses them.
    if (this.#areTimersSuspended) {
      this.#areTimersSuspended = false;
      if (!this.#areTimersPaused) {
        this.#startTimers();
      }
    }

    return () => {
      this.#areTimersSuspended = true;
      this.#stopTimers();
    };
  };

  dispose = (): void => {
    this.#clearTimers();
  };

  removeToast = (toastId: string, skipOnRemove: boolean = false): void => {
    const index = this.toastIndex(toastId);
    if (index === -1) {
      return;
    }

    if (!skipOnRemove) {
      this.#toasts[index].onRemove?.();
    }

    this.#setToasts(this.#toasts.filter((_, toastIndex) => toastIndex !== index));
  };

  remove = this.removeToast;

  addToast = <T extends object = Data>(toast: ToastManagerAddOptions<T>): string => {
    const timeout = this.#timeout;
    const limit = this.#limit;
    const id = toast.id || generateToastId();

    const existingToast = toast.id ? this.#toastMetadata.get(id)?.value : undefined;

    if (existingToast) {
      if (existingToast.transitionStatus !== 'ending') {
        const {
          id: _ignoredId,
          transitionStatus: _ignoredTransitionStatus,
          ...updates
        } = toast as ToastManagerAddOptions<T> & { transitionStatus?: unknown };
        this.updateToastInternal(id, updates as ToastInternalUpdateOptions<T>, true, true);
        return id;
      }
      this.removeToast(id, true);
    }

    const toastToAdd: StoredToast<T> = {
      ...toast,
      id,
      updateKey: 0,
      transitionStatus: 'starting',
    };

    this.#setToasts(applyLimited([toastToAdd, ...this.#toasts], limit));

    const duration = toastToAdd.timeout ?? timeout;
    if (toastToAdd.type !== 'loading' && duration > 0) {
      this.#scheduleTimer(id, duration);
    }

    if (this.expandedOrOutOfFocus) {
      this.pauseTimers();
    }

    return id;
  };

  add = this.addToast;

  updateToast = <T extends object = Data>(
    id: string,
    updates:
      ToastManagerUpdateOptions<T> | ((prevToast: ToastObject<T>) => ToastManagerUpdateOptions<T>),
  ): void => {
    const prevToast = this.#toastMetadata.get(id)?.value as StoredToast<T> | undefined;
    // Never run the updater for an update the store is going to ignore.
    if (!prevToast || prevToast.transitionStatus === 'ending') {
      return;
    }

    // The updater may have called back into the store, so the internal update
    // reads the current state again.
    this.updateToastInternal(
      id,
      typeof updates === 'function' ? updates(prevToast) : updates,
      false,
      true,
    );
  };

  update = this.updateToast;

  updateToastInternal = <T extends object = Data>(
    id: string,
    updates: ToastInternalUpdateOptions<T>,
    resetTimer: boolean = false,
    markUpdated: boolean = false,
  ): void => {
    const timeout = this.#timeout;
    const toasts = this.#toasts;
    const prevToast = this.#toastMetadata.get(id)?.value;

    // Ignore updates for toasts that are already closing.
    // This prevents races where async updates (e.g. promise success/error)
    // can block a dismissal from completing.
    if (!prevToast || prevToast.transitionStatus === 'ending') {
      return;
    }

    const nextToast: StoredToast<T> = {
      ...(prevToast as StoredToast<T>),
      ...updates,
      ...(markUpdated && {
        updateKey: prevToast.updateKey + 1,
      }),
    };

    this.#setToasts(toasts.map((toast) => (toast.id === id ? nextToast : toast)));

    const nextTimeout = nextToast.timeout ?? timeout;

    const shouldHaveTimer =
      nextToast.transitionStatus !== 'ending' && nextToast.type !== 'loading' && nextTimeout > 0;

    const hasTimer = this.#timers.has(id);

    if (!shouldHaveTimer && hasTimer) {
      this.#clearTimer(id);
      return;
    }

    // Schedule or reschedule timer if needed. The timeout can only differ from the
    // previous one when the update carries its own `timeout`.
    if (
      shouldHaveTimer &&
      (!hasTimer || Object.hasOwn(updates, 'timeout') || prevToast.type === 'loading' || resetTimer)
    ) {
      this.#clearTimer(id);

      this.#scheduleTimer(id, nextTimeout);

      if (this.expandedOrOutOfFocus) {
        this.pauseTimers();
      }
    }
  };

  closeToast = (toastId?: string): void => {
    const limit = this.#limit;
    const toasts = this.#toasts;
    const isClosing = (toast: StoredToast) => toastId === undefined || toast.id === toastId;

    if (toastId === undefined) {
      this.#clearTimers();
    } else if (this.#toastMetadata.get(toastId)?.value) {
      this.#clearTimer(toastId);
    } else {
      return;
    }

    const newToasts = applyLimited(
      toasts.map((toast) =>
        isClosing(toast) ? { ...toast, transitionStatus: 'ending' as const, height: 0 } : toast,
      ),
      limit,
    );
    this.#setToasts(newToasts, !newToasts.some((toast) => toast.transitionStatus !== 'ending'));

    toasts.forEach((toast) => {
      if (isClosing(toast) && toast.transitionStatus !== 'ending') {
        toast.onClose?.();
      }
    });

    this.#handleFocusManagement(toastId);
  };

  close = this.closeToast;

  promiseToast = <Value, T extends object = Data>(
    promiseValue: Promise<Value>,
    options: ToastManagerPromiseOptions<Value, T>,
  ): Promise<Value> => {
    // Create a loading toast (which does not auto-dismiss).
    const loadingOptions = resolvePromiseOptions(options.loading);
    const id = this.addToast({
      ...loadingOptions,
      type: 'loading',
    });

    const settle = (type: 'success' | 'error', value: any) => {
      const settledOptions = resolvePromiseOptions(options[type], value);
      this.updateToast(id, {
        ...settledOptions,
        type,
        timeout: settledOptions.timeout,
      });
    };

    const handledPromise = promiseValue
      .then((result: Value) => {
        settle('success', result);
        return result;
      })
      .catch((error) => {
        settle('error', error);
        return Promise.reject(error);
      });

    // Private API used exclusively by `Manager` to handoff the promise
    // back to the manager after it's handled here.
    if (Object.hasOwn(options, 'setPromise')) {
      (options as any).setPromise(handledPromise);
    }

    return handledPromise;
  };

  promise = this.promiseToast;

  pauseTimers(): void {
    if (this.#areTimersPaused) {
      return;
    }
    this.#areTimersPaused = true;
    this.#stopTimers();
  }

  resumeTimers(): void {
    if (!this.#areTimersPaused) {
      return;
    }
    this.#areTimersPaused = false;
    if (!this.#areTimersSuspended) {
      this.#startTimers();
    }
  }

  #stopTimers(): void {
    this.#timers.forEach((timer) => {
      // Timers added while stopped never ran, and stopped timers already
      // recorded their remaining time, so leave both alone.
      if (timer.timeout.isStarted()) {
        timer.timeout.clear();
        // `start` is stamped on every resume, so subtracting from `remaining`
        // (rather than from the original delay) keeps repeated pause/resume
        // cycles from handing the toast extra time.
        timer.remaining = Math.max(timer.remaining - (Date.now() - timer.start), 0);
      }
    });
  }

  #startTimer = (timer: TimerInfo, id: string): void => {
    timer.remaining = timer.remaining > 0 ? timer.remaining : timer.delay;
    timer.timeout.start(timer.remaining, () => {
      this.#clearTimer(id);
      this.closeToast(id);
    });
    timer.start = Date.now();
  };

  #startTimers(): void {
    this.#timers.forEach(this.#startTimer);
  }

  restoreFocusToPrevElement(): boolean {
    returnFocusTo(this.#prevFocusElement);
    const restored = !contains(this.#viewport, activeElement(ownerDocument(this.#viewport)));
    // Clear the F6 origin so later visits don't restore stale focus. Keep it if focus couldn't
    // leave: clearing it unmounts the focus guards, and a focused guard would drop focus without
    // a blur, leaving the viewport `focused`.
    if (restored) {
      this.#prevFocusElement = null;
    }
    return restored;
  }

  /**
   * Remembers where focus was before a pointer press inside the viewport, so closing the toast
   * that took focus can put it back. Call it before the browser moves focus (on `pointerdown`).
   */
  recordPointerFocusOrigin(): void {
    const viewport = this.#viewport;
    const activeEl = activeElement(ownerDocument(viewport)) as HTMLElement | null;

    if (!contains(viewport, activeEl)) {
      this.#pointerFocusOrigin = activeEl;
    } else if (isFocusVisible(activeEl)) {
      // Focus is already inside through the keyboard, so an earlier pointer origin is stale.
      this.#pointerFocusOrigin = null;
    }
  }

  handleDocumentPointerDown = (event: PointerEvent): void => {
    if (event.pointerType !== 'touch') {
      return;
    }

    const target = getTarget(event) as Element | null;
    if (contains(this.#viewport, target)) {
      return;
    }

    // This is explicit touch activity outside the viewport, so the paused
    // interaction state should end even if the window focus state is unchanged.
    this.resumeTimers();
    this.#hovering = false;
    this.#focused = false;
  };

  #scheduleTimer(id: string, delay: number): void {
    const timer: TimerInfo = { timeout: Timeout.create(), start: 0, delay, remaining: delay };
    this.#timers.set(id, timer);

    if (!this.#areTimersSuspended && !this.expandedOrOutOfFocus) {
      this.#startTimer(timer, id);
    }
  }

  #clearTimers(): void {
    this.#timers.forEach((timer) => {
      timer.timeout.clear();
    });
    this.#timers.clear();
    this.#areTimersPaused = false;
  }

  #clearTimer(id: string): void {
    this.#timers.get(id)?.timeout.clear();
    this.#timers.delete(id);

    if (this.#timers.size === 0) {
      // No timers remain to keep paused; clear the flag so a fresh toast's
      // running timer can be paused again on hover/focus.
      this.#areTimersPaused = false;
    }
  }

  #setToasts(newToasts: StoredToast[], clearInteraction: boolean = newToasts.length === 0): void {
    this.#toasts = newToasts;
    this.#toastMetadata = createToastMetadata(newToasts);

    if (clearInteraction) {
      this.#hovering = false;
      this.#focused = false;
    }
  }

  #handleFocusManagement(toastId: string | undefined): void {
    const toasts = this.#toasts;
    const viewport = this.#viewport;
    const activeEl = activeElement(ownerDocument(viewport));
    // `contains` is `false` without a viewport.
    if (!contains(viewport, activeEl)) {
      return;
    }

    if (!isFocusVisible(activeEl)) {
      // A pointer press focused a toast (or one of its buttons). When that toast is the one
      // closing, return focus to where it was before the press instead of letting it fall to
      // `<body>` on unmount. Closing another toast leaves it where it is.
      const closingElement =
        toastId === undefined
          ? this.#viewport
          : this.#toastMetadata.get(toastId)?.value.ref?.current;

      if (contains(closingElement, activeEl)) {
        const origin = this.#pointerFocusOrigin;
        this.#pointerFocusOrigin = null;
        if (origin) {
          returnFocusTo(origin);
        } else {
          // The toast was reached with F6 first, so the F6 origin is the place to return to.
          this.restoreFocusToPrevElement();
        }
      }
      return;
    }

    if (toastId === undefined) {
      this.restoreFocusToPrevElement();
      return;
    }

    const currentIndex = this.toastIndex(toastId);

    // A toast that was `limited` stays `inert` until the DOM updates, so it can't take focus yet.
    const scan = (from: number, step: number) => {
      for (let index = from; index >= 0 && index < toasts.length; index += step) {
        const element = toasts[index].ref?.current;
        if (toasts[index].transitionStatus !== 'ending' && element && !element.inert) {
          return element;
        }
      }
      return null;
    };

    // Try to find the next toast that can hold focus, then fall back to the previous one.
    const nextElement = scan(currentIndex + 1, 1) ?? scan(currentIndex - 1, -1);

    if (nextElement) {
      nextElement.focus();
    } else {
      this.restoreFocusToPrevElement();
    }
  }
}
