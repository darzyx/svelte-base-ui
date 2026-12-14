import { untrack } from 'svelte';

class HighlightSlot {
  highlighted = $state(false);
}

/**
 * O(1) per-element highlight tracker for large lists (Menu, Select, Combobox).
 * Each item reads only its own `HighlightSlot.highlighted` signal via `isHighlighted(el)`.
 * Moving highlight from `prev` to `next` updates at most two reactive slots regardless of list size.
 */
export class HighlightTracker {
  #slots = new WeakMap<HTMLElement, HighlightSlot>();
  #current: HTMLElement | null = null;

  #getSlot(element: HTMLElement): HighlightSlot {
    let slot = this.#slots.get(element);
    if (!slot) {
      slot = new HighlightSlot();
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
    return this.#getSlot(element).highlighted;
  }

  set(next: HTMLElement | null): void {
    const prev = this.#current;
    if (prev === next) {
      return;
    }
    this.#current = next;
    untrack(() => {
      if (prev) {
        const prevSlot = this.#slots.get(prev);
        if (prevSlot) {
          prevSlot.highlighted = false;
        }
      }
      if (next) {
        this.#getSlot(next).highlighted = true;
      }
    });
  }
}
