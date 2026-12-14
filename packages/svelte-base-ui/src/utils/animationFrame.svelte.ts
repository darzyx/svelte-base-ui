import { onDestroy } from 'svelte';
import { isDev } from './env.js';

type AnimationFrameId = number;
const EMPTY = null;

let LAST_RAF = typeof globalThis !== 'undefined' ? globalThis.requestAnimationFrame : undefined;

class Scheduler {
  callbacks: Array<FrameRequestCallback | null> = [];
  callbacksCount = 0;
  nextId = 1;
  startId = 1;
  isScheduled = false;

  tick = (timestamp: number): void => {
    this.isScheduled = false;

    const currentCallbacks = this.callbacks;
    const currentCallbacksCount = this.callbacksCount;

    this.callbacks = [];
    this.callbacksCount = 0;
    this.startId = this.nextId;

    if (currentCallbacksCount > 0) {
      for (let i = 0; i < currentCallbacks.length; i += 1) {
        currentCallbacks[i]?.(timestamp);
      }
    }
  };

  request(fn: FrameRequestCallback): AnimationFrameId {
    const id = this.nextId;
    this.nextId += 1;
    this.callbacks.push(fn);
    this.callbacksCount += 1;

    const raf = globalThis.requestAnimationFrame;
    const didRAFChange = isDev() && LAST_RAF !== raf && ((LAST_RAF = raf), true);

    if (!this.isScheduled || didRAFChange) {
      raf(this.tick);
      this.isScheduled = true;
    }
    return id;
  }

  cancel(id: AnimationFrameId): void {
    const index = id - this.startId;
    if (index < 0 || index >= this.callbacks.length) {
      return;
    }
    if (this.callbacks[index] === null) {
      return;
    }
    this.callbacks[index] = null;
    this.callbacksCount -= 1;
  }
}

let scheduler = new Scheduler();

export function resetAnimationFrameScheduler(): void {
  const previous = scheduler;
  scheduler = new Scheduler();
  scheduler.nextId = previous.nextId;
  scheduler.startId = previous.nextId;
  previous.callbacks = [];
  previous.callbacksCount = 0;
}

export class AnimationFrame {
  static create(): AnimationFrame {
    return new AnimationFrame();
  }

  static request(fn: FrameRequestCallback): AnimationFrameId {
    return scheduler.request(fn);
  }

  static cancel(id: AnimationFrameId): void {
    return scheduler.cancel(id);
  }

  currentId: AnimationFrameId | null = EMPTY;

  request(fn: () => void): void {
    this.cancel();
    this.currentId = scheduler.request(() => {
      this.currentId = EMPTY;
      fn();
    });
  }

  cancel = (): void => {
    if (this.currentId !== EMPTY) {
      scheduler.cancel(this.currentId);
      this.currentId = EMPTY;
    }
  };

  disposeEffect = (): (() => void) => {
    return this.cancel;
  };
}

export function createAnimationFrame(): AnimationFrame {
  const frame = AnimationFrame.create();
  try {
    onDestroy(frame.cancel);
  } catch {
    // Allow creation outside component init
  }
  return frame;
}
