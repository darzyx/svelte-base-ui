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
  timeout?: Timeout | undefined;
  start: number;
  delay: number;
  remaining: number;
  callback: () => void;
}

function resolvePromiseOptions<T, Data extends object>(
  options:
    | string
    | ToastManagerUpdateOptions<Data>
    | ((result: T) => string | ToastManagerUpdateOptions<Data>),
  result?: T,
): ToastManagerUpdateOptions<Data> {
  if (typeof options === 'string') {
    return {
      description: options,
    };
  }

  if (typeof options === 'function') {
    const resolvedOptions = options(result as T);
    return typeof resolvedOptions === 'string' ? { description: resolvedOptions } : resolvedOptions;
  }

  return options;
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
    return () => {
      this.#timers.forEach((timer) => {
        timer.timeout?.clear();
      });
      this.#timers.clear();
    };
  };

  dispose = (): void => {
    this.#timers.forEach((timer) => {
      timer.timeout?.clear();
    });
    this.#timers.clear();
  };

  removeToast = (toastId: string, skipOnRemove: boolean = false): void => {
    const index = this.toastIndex(toastId);
    if (index === -1) {
      return;
    }

    const toast = this.#toasts[index];
    if (!skipOnRemove) {
      toast?.onRemove?.();
    }

    const newToasts = [...this.#toasts];
    newToasts.splice(index, 1);
    this.#setToasts(newToasts);
  };

  remove = this.removeToast;

  addToast = <T extends object = Data>(toast: ToastManagerAddOptions<T>): string => {
    const timeout = this.#timeout;
    const limit = this.#limit;
    const id = toast.id || generateToastId();

    if (toast.id) {
      const existingToast = this.#toastMetadata.get(toast.id)?.value;

      if (existingToast) {
        if (existingToast.transitionStatus === 'ending') {
          this.removeToast(toast.id, true);
        } else {
          const {
            id: _ignoredId,
            transitionStatus: _ignoredTransitionStatus,
            ...updates
          } = toast as ToastManagerAddOptions<T> & { transitionStatus?: unknown };
          this.updateToastInternal(toast.id, updates as ToastInternalUpdateOptions<T>, true, true);
          return toast.id;
        }
      }
    }

    const toastToAdd: StoredToast<T> = {
      ...toast,
      id,
      updateKey: 0,
      transitionStatus: 'starting',
    };

    const updatedToasts = [toastToAdd, ...this.#toasts];
    this.#setToasts(applyLimited(updatedToasts, limit));

    const duration = toastToAdd.timeout ?? timeout;
    if (toastToAdd.type !== 'loading' && duration > 0) {
      this.#scheduleTimer(id, duration, () => this.closeToast(id));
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
      | ToastManagerUpdateOptions<T>
      | ((prevToast: ToastObject<T>) => ToastManagerUpdateOptions<T>),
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
    if (!prevToast) {
      return;
    }

    // Ignore updates for toasts that are already closing.
    // This prevents races where async updates (e.g. promise success/error)
    // can block a dismissal from completing.
    if (prevToast.transitionStatus === 'ending') {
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
    const prevTimeout = prevToast.timeout ?? timeout;

    const timeoutUpdated = Object.hasOwn(updates, 'timeout');

    const shouldHaveTimer =
      nextToast.transitionStatus !== 'ending' && nextToast.type !== 'loading' && nextTimeout > 0;

    const hasTimer = this.#timers.has(id);
    const timeoutChanged = prevTimeout !== nextTimeout;
    const wasLoading = prevToast.type === 'loading';

    if (!shouldHaveTimer && hasTimer) {
      this.#clearTimer(id);
      return;
    }

    // Schedule or reschedule timer if needed
    if (
      shouldHaveTimer &&
      (!hasTimer || timeoutChanged || timeoutUpdated || wasLoading || resetTimer)
    ) {
      this.#clearTimer(id);

      this.#scheduleTimer(id, nextTimeout, () => this.closeToast(id));

      if (this.expandedOrOutOfFocus) {
        this.pauseTimers();
      }
    }
  };

  closeToast = (toastId?: string): void => {
    const closeAll = toastId === undefined;
    const limit = this.#limit;
    const toasts = this.#toasts;
    let toastsToClose: StoredToast[];

    if (closeAll) {
      toastsToClose = toasts;
      this.#clearTimers();
    } else {
      const toast = this.#toastMetadata.get(toastId)?.value;
      if (!toast) {
        return;
      }
      toastsToClose = [toast];
      this.#clearTimer(toastId);
    }

    const endingToasts = toasts.map((item) =>
      closeAll || item.id === toastId
        ? { ...item, transitionStatus: 'ending' as const, height: 0 }
        : item,
    );
    const newToasts = applyLimited(endingToasts, limit);
    this.#setToasts(
      newToasts,
      !newToasts.some((toast) => toast.transitionStatus !== 'ending'),
    );

    toastsToClose.forEach((toast) => {
      if (toast.transitionStatus !== 'ending') {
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

    const handledPromise = promiseValue
      .then((result: Value) => {
        const successOptions = resolvePromiseOptions(options.success, result);
        this.updateToast(id, {
          ...successOptions,
          type: 'success',
          timeout: successOptions.timeout,
        });

        return result;
      })
      .catch((error) => {
        const errorOptions = resolvePromiseOptions(options.error, error);
        this.updateToast(id, {
          ...errorOptions,
          type: 'error',
          timeout: errorOptions.timeout,
        });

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
    this.#timers.forEach((timer) => {
      // Timers added while already paused have no running timeout, so their
      // `remaining` is still the full delay and must be left alone.
      if (timer.timeout) {
        timer.timeout.clear();
        // `start` is stamped on every resume, so subtracting from `remaining`
        // (rather than from the original delay) keeps repeated pause/resume
        // cycles from handing the toast extra time.
        timer.remaining = Math.max(timer.remaining - (Date.now() - timer.start), 0);
      }
    });
  }

  resumeTimers(): void {
    if (!this.#areTimersPaused) {
      return;
    }
    this.#areTimersPaused = false;
    this.#timers.forEach((timer, id) => {
      timer.remaining = timer.remaining > 0 ? timer.remaining : timer.delay;
      timer.timeout ??= Timeout.create();
      timer.timeout.start(timer.remaining, () => {
        this.#handleTimerFired(id);
        timer.callback();
      });
      timer.start = Date.now();
    });
  }

  restoreFocusToPrevElement(): void {
    this.#prevFocusElement?.focus({ preventScroll: true });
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

  #scheduleTimer(id: string, delay: number, callback: () => void): void {
    const start = Date.now();
    const shouldStartActive = !this.expandedOrOutOfFocus;
    const currentTimeout = shouldStartActive ? Timeout.create() : undefined;

    currentTimeout?.start(delay, () => {
      this.#handleTimerFired(id);
      callback();
    });

    this.#timers.set(id, {
      timeout: currentTimeout,
      start,
      delay,
      remaining: delay,
      callback,
    });
  }

  #clearTimers(): void {
    this.#timers.forEach((timer) => {
      timer.timeout?.clear();
    });
    this.#timers.clear();
    this.#areTimersPaused = false;
  }

  #clearTimer(id: string): void {
    const timer = this.#timers.get(id);
    timer?.timeout?.clear();
    this.#timers.delete(id);

    this.#resetPausedStateIfNoTimersRemain();
  }

  #handleTimerFired(id: string): void {
    this.#timers.delete(id);
    this.#resetPausedStateIfNoTimersRemain();
  }

  #resetPausedStateIfNoTimersRemain(): void {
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
    const activeEl = activeElement(ownerDocument(this.#viewport));
    if (!this.#viewport || !contains(this.#viewport, activeEl) || !isFocusVisible(activeEl)) {
      return;
    }

    if (toastId === undefined) {
      this.restoreFocusToPrevElement();
      return;
    }

    const toasts = this.#toasts;
    const currentIndex = this.toastIndex(toastId);

    const scan = (from: number, step: number) => {
      for (let index = from; index >= 0 && index < toasts.length; index += step) {
        if (toasts[index].transitionStatus !== 'ending') {
          return toasts[index];
        }
      }
      return null;
    };

    // Try to find the next toast that isn't animating out, then fall back to the previous one.
    const nextToast = scan(currentIndex + 1, 1) ?? scan(currentIndex - 1, -1);

    if (nextToast) {
      nextToast.ref?.current?.focus();
    } else {
      this.restoreFocusToPrevElement();
    }
  }
}
