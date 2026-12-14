import { onDestroy } from 'svelte';

type TimeoutId = ReturnType<typeof setTimeout> | 0;
const EMPTY: TimeoutId = 0;

export class Timeout {
  static create(): Timeout {
    return new Timeout();
  }

  currentId: TimeoutId = EMPTY;

  start(delay: number, fn: () => void): void {
    this.clear();
    this.currentId = setTimeout(() => {
      this.currentId = EMPTY;
      fn();
    }, delay);
  }

  isStarted(): boolean {
    return this.currentId !== EMPTY;
  }

  clear = (): void => {
    if (this.currentId !== EMPTY) {
      clearTimeout(this.currentId);
      this.currentId = EMPTY;
    }
  };

  disposeEffect = (): (() => void) => {
    return this.clear;
  };
}

/**
 * A `setTimeout` wrapper with automatic cleanup on component destroy.
 */
export function createTimeout(): Timeout {
  const timeout = Timeout.create();
  try {
    onDestroy(timeout.clear);
  } catch {
    // Allow creation outside component init (e.g. inside $effect or tests)
  }
  return timeout;
}
