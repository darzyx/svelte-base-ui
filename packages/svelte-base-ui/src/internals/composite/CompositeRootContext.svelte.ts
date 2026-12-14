import { createContext } from 'svelte';

export interface HighlightSignal {
  highlighted: boolean;
}

export type CompositeMetadata<CustomMetadata = Record<string, any>> = {
  index: number;
} & CustomMetadata;

/**
 * O(1) identity-keyed highlight signal store.
 * Slots are keyed by DOM element identity rather than numeric index so inserting, removing,
 * or reordering items never corrupts or collides with another item's highlight slot.
 */
export class CompositeHighlightStore {
  private slots = new Map<HTMLElement, HighlightSignal>();
  private activeElement: HTMLElement | null = null;
  private currentIndex = $state<number>(0);

  constructor(initialIndex: number = 0) {
    this.currentIndex = initialIndex;
  }

  get highlightedIndex(): number {
    return this.currentIndex;
  }

  get highlightedElement(): HTMLElement | null {
    return this.activeElement;
  }

  setHighlighted(nextIndex: number, nextElement: HTMLElement | null): void {
    const prevEl = this.activeElement;
    this.currentIndex = nextIndex;
    if (prevEl === nextElement) {
      return;
    }
    if (prevEl) {
      const prevSlot = this.slots.get(prevEl);
      if (prevSlot) {
        prevSlot.highlighted = false;
      }
    }
    this.activeElement = nextElement;
    if (nextElement) {
      const nextSlot = this.slots.get(nextElement);
      if (nextSlot) {
        nextSlot.highlighted = true;
      }
    }
  }

  getSlot(element: HTMLElement): HighlightSignal {
    let slot = this.slots.get(element);
    if (!slot) {
      const box = $state<HighlightSignal>({ highlighted: this.activeElement === element });
      this.slots.set(element, box);
      slot = box;
    }
    return slot;
  }

  releaseSlot(element: HTMLElement): void {
    this.slots.delete(element);
    if (this.activeElement === element) {
      this.activeElement = null;
    }
  }
}

export interface CompositeRootContextValue<Metadata = any> {
  readonly highlightedIndex: number;
  onHighlightedIndexChange: (index: number, shouldScrollIntoView?: boolean) => void;
  getHighlightSlot: (element: HTMLElement) => HighlightSignal;
  releaseHighlightSlot: (element: HTMLElement) => void;
  readonly highlightItemOnHover: boolean;
  relay: (event: KeyboardEvent) => void;
  registerElement: (element: HTMLElement, metadata?: Metadata) => () => void;
  updateMetadata: (element: HTMLElement, metadata: Metadata) => void;
  getIndex: (element: HTMLElement | null) => number;
  readonly elements: ReadonlyArray<HTMLElement>;
}

const [getCompositeRootInternal, setCompositeRootInternal] =
  createContext<CompositeRootContextValue>();

export function setCompositeRootContext<Metadata = any>(
  value: CompositeRootContextValue<Metadata>,
): void {
  setCompositeRootInternal(value as CompositeRootContextValue);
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
