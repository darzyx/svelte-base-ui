import type { InteractionType } from '../../floating/types.js';
import { platform } from '../platform/index.js';

export interface OpenInteractionTypeTracker {
  readonly openMethod: InteractionType | null;
  reset: () => void;
  triggerProps: {
    onpointerdown: (event: PointerEvent) => void;
    onclick: (event: MouseEvent) => void;
  };
}

/**
 * Tracks the interaction type (`'mouse' | 'touch' | 'pen' | 'keyboard' | ''`) that opened a popup,
 * matching upstream `useOpenInteractionType` + `useEnhancedClickHandler` (including the iOS Safari
 * hit-slop touch fallback).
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
        if (event.defaultPrevented || open()) {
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
        const clickPointerType =
          'pointerType' in event ? ((event as PointerEvent).pointerType as InteractionType) : '';
        let interactionType: InteractionType;
        if (event.detail === 0 && !lastPointerType && !clickPointerType) {
          interactionType = 'keyboard';
        } else {
          interactionType = lastPointerType || clickPointerType || '';
        }
        lastPointerType = '';
        // On iOS Safari, hit-slop taps may fire click/mousedown without pointerdown.
        setMethod(interactionType || (platform.os.ios ? 'touch' : ''));
      },
    },
  };
}
