import { onDestroy } from 'svelte';

type IntervalId = ReturnType<typeof setInterval> | 0;
const EMPTY: IntervalId = 0;

export class Interval {
  static create(): Interval {
    return new Interval();
  }

  currentId: IntervalId = EMPTY;

  start(delay: number, fn: () => void): void {
    this.clear();
    this.currentId = setInterval(fn, delay);
  }

  isStarted(): boolean {
    return this.currentId !== EMPTY;
  }

  clear = (): void => {
    if (this.currentId !== EMPTY) {
      clearInterval(this.currentId);
      this.currentId = EMPTY;
    }
  };
}

export function createInterval(): Interval {
  const interval = Interval.create();
  try {
    onDestroy(interval.clear);
  } catch {
    // Allow creation outside component init
  }
  return interval;
}
