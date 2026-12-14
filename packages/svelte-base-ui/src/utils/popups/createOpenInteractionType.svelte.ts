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
export function createOpenInteractionType(open: () => boolean): OpenInteractionTypeTracker {
  let openMethod = $state<InteractionType | null>(null);
  let lastPointerType: InteractionType = '';

  function reset(): void {
    openMethod = null;
    lastPointerType = '';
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
        openMethod = lastPointerType;
      },
      onclick(event: MouseEvent) {
        if (open()) {
          return;
        }
        if (event.detail === 0 && !lastPointerType) {
          openMethod = 'keyboard';
        } else if (!openMethod) {
          openMethod = lastPointerType || 'mouse';
        }
        lastPointerType = '';
      },
    },
  };
}
