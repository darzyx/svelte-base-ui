import { createSubscriber } from 'svelte/reactivity';

class HighlightSlot {
  #subscribe: () => void;
  #update: (() => void) | undefined;
  highlighted: boolean;

  constructor(initial: boolean) {
    this.highlighted = initial;
    this.#subscribe = createSubscriber((update) => {
      this.#update = update;
      return () => {
        this.#update = undefined;
      };
    });
  }

  read(): boolean {
    this.#subscribe();
    return this.highlighted;
  }

  write(next: boolean): void {
    if (this.highlighted === next) {
      return;
    }
    this.highlighted = next;
    this.#update?.();
  }
}

/**
 * O(1) per-element highlight tracker for large lists (Menu, Select, Combobox).
 * Each item reads only its own `HighlightSlot` via `isHighlighted(el)`.
 * Moving highlight from `prev` to `next` notifies at most two reactive slots
 * regardless of list size.
 */
export class HighlightTracker {
  #slots = new WeakMap<HTMLElement, HighlightSlot>();
  #current: HTMLElement | null = null;

  #getSlot(element: HTMLElement): HighlightSlot {
    let slot = this.#slots.get(element);
    if (!slot) {
      slot = new HighlightSlot(this.#current === element);
      this.#slots.set(element, slot);
    }
    return slot;
  }

  get current(): HTMLElement | null {
    return this.#current;
  }

  isHighlighted(element: HTMLElement | null): boolean {
    if (!element) {
      return false;
    }
    return this.#getSlot(element).read();
  }

  set(next: HTMLElement | null): void {
    const prev = this.#current;
    if (prev === next) {
      return;
    }
    this.#current = next;
    if (prev) {
      this.#slots.get(prev)?.write(false);
    }
    if (next) {
      this.#slots.get(next)?.write(true);
    }
  }
}
