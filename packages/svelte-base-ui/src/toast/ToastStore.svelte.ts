import { generateToastId } from './createToastManager.js';
import type {
  ToastManagerAddOptions,
  ToastManagerPromiseOptions,
  ToastManagerUpdateOptions,
  ToastObject,
} from './types.js';

interface TimerEntry {
  timeoutId: ReturnType<typeof setTimeout> | null;
  start: number;
  delay: number;
  remaining: number;
  callback: () => void;
}

function normalizeToastOption<Data extends object>(
  opt: string | ToastManagerUpdateOptions<Data>,
): ToastManagerUpdateOptions<Data> {
  return typeof opt === 'string' ? { description: opt } : opt;
}

export class ToastStore<Data extends object = any> {
  #toasts = $state.raw<Array<ToastObject<Data>>>([]);
  #timeout = $state(5000);
  #limit = $state(3);
  #hovering = $state(false);
  #focused = $state(false);
  #isWindowFocused = $state(true);
  #viewport = $state.raw<HTMLElement | null>(null);
  #prevFocusElement: HTMLElement | null = null;

  #timers = new Map<string, TimerEntry>();
  #paused = false;

  constructor(options: { timeout?: number; limit?: number } = {}) {
    this.#timeout = options.timeout ?? 5000;
    this.#limit = options.limit ?? 3;
  }

  get toasts(): Array<ToastObject<Data>> {
    return this.#toasts;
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

  get expanded(): boolean {
    return this.#hovering || this.#focused;
  }

  get viewport(): HTMLElement | null {
    return this.#viewport;
  }

  setViewport(el: HTMLElement | null): void {
    this.#viewport = el;
  }

  get prevFocusElement(): HTMLElement | null {
    return this.#prevFocusElement;
  }

  setPrevFocusElement(el: HTMLElement | null): void {
    this.#prevFocusElement = el;
  }

  syncProviderProps(timeout: number, limit: number): void {
    this.#timeout = timeout;
    if (this.#limit !== limit) {
      this.#limit = limit;
      this.#toasts = this.#applyLimit(this.#toasts);
    }
  }

  #applyLimit(list: Array<ToastObject<Data>>): Array<ToastObject<Data>> {
    let activeCount = 0;
    return list.map((toast) => {
      if (toast.transitionStatus === 'ending') {
        return toast;
      }
      activeCount += 1;
      const limited = activeCount > this.#limit;
      if (Boolean(toast.limited) === limited) {
        return toast;
      }
      return { ...toast, limited };
    });
  }

  #scheduleTimer(id: string, delay: number): void {
    this.#clearTimer(id);
    if (delay <= 0) {
      return;
    }

    const callback = () => {
      this.#timers.delete(id);
      this.close(id);
    };

    const entry: TimerEntry = {
      timeoutId: this.#paused ? null : setTimeout(callback, delay),
      start: Date.now(),
      delay,
      remaining: delay,
      callback,
    };

    this.#timers.set(id, entry);
  }

  #clearTimer(id: string): void {
    const entry = this.#timers.get(id);
    if (entry) {
      if (entry.timeoutId !== null) {
        clearTimeout(entry.timeoutId);
      }
      this.#timers.delete(id);
    }
  }

  pauseTimers(): void {
    if (this.#paused) return;
    this.#paused = true;
    const now = Date.now();
    this.#timers.forEach((entry) => {
      if (entry.timeoutId !== null) {
        clearTimeout(entry.timeoutId);
        entry.timeoutId = null;
        entry.remaining = Math.max(0, entry.remaining - (now - entry.start));
      }
    });
  }

  resumeTimers(): void {
    if (!this.#paused) return;
    if (this.#hovering || this.#focused || !this.#isWindowFocused) {
      return;
    }
    this.#paused = false;
    const now = Date.now();
    this.#timers.forEach((entry) => {
      if (entry.timeoutId === null) {
        entry.start = now;
        entry.timeoutId = setTimeout(entry.callback, entry.remaining);
      }
    });
  }

  setHovering(value: boolean): void {
    this.#hovering = value;
    if (value) {
      this.pauseTimers();
    } else {
      this.resumeTimers();
    }
  }

  setFocused(value: boolean): void {
    this.#focused = value;
    if (value) {
      this.pauseTimers();
    } else {
      this.resumeTimers();
    }
  }

  setWindowFocused(value: boolean): void {
    this.#isWindowFocused = value;
    if (!value) {
      this.pauseTimers();
    } else {
      this.resumeTimers();
    }
  }

  add = <T extends Data = Data>(options: ToastManagerAddOptions<T>): string => {
    const id = options.id || generateToastId();
    const effectiveTimeout = options.timeout ?? this.#timeout;

    const newToast: ToastObject<Data> = {
      ...(options as ToastObject<Data>),
      id,
      timeout: effectiveTimeout,
      transitionStatus: 'starting',
    };

    // Prepend newest toast at index 0 (matching upstream stack order)
    const filtered = this.#toasts.filter((t) => t.id !== id);
    this.#toasts = this.#applyLimit([newToast, ...filtered]);

    queueMicrotask(() => {
      this.#toasts = this.#toasts.map((t) =>
        t.id === id && t.transitionStatus === 'starting'
          ? { ...t, transitionStatus: undefined }
          : t,
      );
    });

    if (effectiveTimeout > 0) {
      this.#scheduleTimer(id, effectiveTimeout);
    }

    return id;
  };

  update = <T extends Data = Data>(
    id: string,
    updates:
      | ToastManagerUpdateOptions<T>
      | ((prevToast: ToastObject<T>) => ToastManagerUpdateOptions<T>),
  ): void => {
    this.#toasts = this.#toasts.map((toast) => {
      if (toast.id !== id) {
        return toast;
      }
      const patch =
        typeof updates === 'function' ? updates(toast as unknown as ToastObject<T>) : updates;
      const merged = { ...toast, ...patch } as ToastObject<Data>;
      if (patch.timeout !== undefined) {
        if (patch.timeout > 0) {
          this.#scheduleTimer(id, patch.timeout);
        } else {
          this.#clearTimer(id);
        }
      }
      return merged;
    });
  };

  setToastHeight(id: string, height: number): void {
    let changed = false;
    const next = this.#toasts.map((t) => {
      if (t.id === id && t.height !== height) {
        changed = true;
        return { ...t, height };
      }
      return t;
    });
    if (changed) {
      this.#toasts = next;
    }
  }

  close = (id?: string): void => {
    if (!id) {
      const ids = this.#toasts.map((t) => t.id);
      for (const toastId of ids) {
        this.close(toastId);
      }
      return;
    }

    const target = this.#toasts.find((t) => t.id === id);
    if (!target || target.transitionStatus === 'ending') {
      return;
    }

    this.#clearTimer(id);
    target.onClose?.();

    this.#toasts = this.#applyLimit(
      this.#toasts.map((t) => (t.id === id ? { ...t, transitionStatus: 'ending' } : t)),
    );
  };

  remove = (id: string): void => {
    const target = this.#toasts.find((t) => t.id === id);
    if (!target) {
      return;
    }
    this.#clearTimer(id);
    this.#toasts = this.#applyLimit(this.#toasts.filter((t) => t.id !== id));
    target.onRemove?.();
  };

  promise = <Value, T extends Data = Data>(
    promiseValue: Promise<Value>,
    options: ToastManagerPromiseOptions<Value, T>,
  ): Promise<Value> => {
    const loadingOpts = normalizeToastOption(options.loading);
    const id = this.add({
      ...loadingOpts,
      type: loadingOpts.type ?? 'loading',
      timeout: loadingOpts.timeout ?? 0,
    });

    return promiseValue.then(
      (result) => {
        const successRaw =
          typeof options.success === 'function' ? options.success(result) : options.success;
        const successOpts = normalizeToastOption(successRaw);
        this.update(id, {
          ...successOpts,
          type: successOpts.type ?? 'success',
          timeout: successOpts.timeout ?? this.#timeout,
        });
        return result;
      },
      (err) => {
        const errorRaw =
          typeof options.error === 'function' ? options.error(err) : options.error;
        const errorOpts = normalizeToastOption(errorRaw);
        this.update(id, {
          ...errorOpts,
          type: errorOpts.type ?? 'error',
          timeout: errorOpts.timeout ?? this.#timeout,
        });
        throw err;
      },
    );
  };

  dispose = (): void => {
    this.#timers.forEach((entry) => {
      if (entry.timeoutId !== null) {
        clearTimeout(entry.timeoutId);
      }
    });
    this.#timers.clear();
  };
}
