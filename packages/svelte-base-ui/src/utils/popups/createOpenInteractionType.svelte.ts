import type { InteractionType } from '../../floating/types.js';

export interface OpenInteractionTypeTracker {
  readonly openMethod: InteractionType | null;
  reset: () => void;
  triggerProps: {
    onpointerdown: (event: PointerEvent) => void;
    onclick: (event: MouseEvent) => void;
  };
}

/**
 * Tracks the interaction type (`'mouse' | 'touch' | 'pen' | 'keyboard' | ''`) that opened a popup.
 */
export function createOpenInteractionType(
  open: () => boolean,
  onChange?: (type: InteractionType | null) => void,
): OpenInteractionTypeTracker {
  let openMethod = $state<InteractionType | null>(null);
  let lastPointerType: InteractionType = '';

  function setMethod(next: InteractionType | null): void {
    openMethod = next;
    onChange?.(next);
  }

  function reset(): void {
    lastPointerType = '';
    setMethod(null);
  }

  return {
    get openMethod() {
      return openMethod;
    },
    reset,
    triggerProps: {
      onpointerdown(event: PointerEvent) {
        if (open()) {
          return;
        }
        lastPointerType = (event.pointerType as InteractionType) || '';
        if (lastPointerType) {
          setMethod(lastPointerType);
        }
      },
      onclick(event: MouseEvent) {
        if (open()) {
          return;
        }
        const next: InteractionType =
          event.detail === 0 && !lastPointerType ? 'keyboard' : lastPointerType || 'mouse';
        lastPointerType = '';
        setMethod(next);
      },
    },
  };
}
