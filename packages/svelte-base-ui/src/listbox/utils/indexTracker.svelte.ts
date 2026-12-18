import { createSubscriber } from 'svelte/reactivity';

class ReactiveFlag {
  #subscribe: () => void;
  #update: (() => void) | undefined;
  value: boolean;

  constructor(initial: boolean, onUnused: () => void) {
    this.value = initial;
    this.#subscribe = createSubscriber((update) => {
      this.#update = update;
      return () => {
        this.#update = undefined;
        onUnused();
      };
    });
  }

  read(): boolean {
    this.#subscribe();
    return this.value;
  }

  write(next: boolean): void {
    if (this.value === next) {
      return;
    }
    this.value = next;
    this.#update?.();
  }
}

/**
 * O(1) per-index reactive tracker for large lists.
 * Each item subscribes only to its own index slot via `is(index)`.
 * Moving the active or highlighted index from `prev` to `next` notifies at most
 * two reactive slots regardless of list size.
 */
export class IndexTracker {
  #slots = new Map<number, ReactiveFlag>();
  #current: number | null = null;

  get current(): number | null {
    return this.#current;
  }

  is(index: number): boolean {
    if (index < 0) {
      return false;
    }
    if (!$effect.tracking()) {
      return this.#current === index;
    }
    let slot = this.#slots.get(index);
    if (!slot) {
      slot = new ReactiveFlag(this.#current === index, () => {
        if (this.#slots.get(index) === slot) {
          this.#slots.delete(index);
        }
      });
      this.#slots.set(index, slot);
    }
    return slot.read();
  }

  set(next: number | null): void {
    const prev = this.#current;
    if (prev === next) {
      return;
    }
    this.#current = next;
    if (prev !== null) {
      this.#slots.get(prev)?.write(false);
    }
    if (next !== null) {
      this.#slots.get(next)?.write(true);
    }
  }
}
