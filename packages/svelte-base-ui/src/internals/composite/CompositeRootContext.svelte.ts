import { createContext } from 'svelte';

export interface HighlightSignal {
  highlighted: boolean;
}

/**
 * O(1) per-index highlight signal map.
 * Updating the highlighted index notifies only the previous and next index slots—never O(n) items.
 */
export class CompositeHighlightStore {
  private slots = new Map<number, HighlightSignal>();
  private currentIndex = $state<number>(0);

  constructor(initialIndex: number = 0) {
    this.currentIndex = initialIndex;
  }

  get highlightedIndex(): number {
    return this.currentIndex;
  }

  setHighlightedIndex(nextIndex: number): void {
    const prevIndex = this.currentIndex;
    if (prevIndex === nextIndex) {
      return;
    }
    const prevSlot = this.slots.get(prevIndex);
    if (prevSlot) {
      prevSlot.highlighted = false;
    }
    this.currentIndex = nextIndex;
    const nextSlot = this.slots.get(nextIndex);
    if (nextSlot) {
      nextSlot.highlighted = true;
    }
  }

  getSlot(index: number): HighlightSignal {
    let slot = this.slots.get(index);
    if (!slot) {
      const box = $state<HighlightSignal>({ highlighted: this.currentIndex === index });
      this.slots.set(index, box);
      slot = box;
    }
    return slot;
  }

  releaseSlot(index: number): void {
    this.slots.delete(index);
  }
}

export interface CompositeRootContextValue {
  readonly highlightedIndex: number;
  onHighlightedIndexChange: (index: number, shouldScrollIntoView?: boolean) => void;
  getHighlightSlot: (index: number) => HighlightSignal;
  releaseHighlightSlot: (index: number) => void;
  readonly highlightItemOnHover: boolean;
  relay: (event: KeyboardEvent) => void;
  registerElement: (element: HTMLElement, metadata?: unknown) => () => void;
  getIndex: (element: HTMLElement | null) => number;
  readonly elements: ReadonlyArray<HTMLElement>;
}

const [getCompositeRootInternal, setCompositeRootInternal] =
  createContext<CompositeRootContextValue>();

export function setCompositeRootContext(value: CompositeRootContextValue): void {
  setCompositeRootInternal(value);
}

export function useCompositeRootContext(optional: true): CompositeRootContextValue | undefined;
export function useCompositeRootContext(optional?: false): CompositeRootContextValue;
export function useCompositeRootContext(
  optional: boolean = false,
): CompositeRootContextValue | undefined {
  try {
    const ctx = getCompositeRootInternal();
    if (!ctx && !optional) {
      throw new Error('Base UI: CompositeRootContext is missing.');
    }
    return ctx;
  } catch {
    if (optional) {
      return undefined;
    }
    throw new Error('Base UI: CompositeRootContext is missing.');
  }
}
