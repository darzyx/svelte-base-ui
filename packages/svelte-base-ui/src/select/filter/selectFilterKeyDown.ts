import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import { stopEvent } from '../../floating/utils/event.js';
import { dispatchClickWithModifiers } from '../../utils/dispatchClickWithModifiers.js';
import type { SelectStore } from '../store/SelectStore.svelte.js';

let refocusing = false;

/**
 * Hands focus back to the input that owns it while the user keeps interacting: the pointer entered
 * its popup, or the list replays a key that landed on it. Focus handlers that run during the call
 * see `isRefocusingOwner()` and treat the move as a continuation rather than the user leaving.
 */
export function refocusOwner(owner: HTMLElement): void {
  refocusing = true;
  try {
    owner.focus({ preventScroll: true });
  } finally {
    refocusing = false;
  }
}

export function isRefocusingOwner(): boolean {
  return refocusing;
}

/** Whether a key types a character, which belongs in the filter input. */
export function isTypingKey(event: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey'>): boolean {
  return (
    event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey
  );
}

export type SelectFilterKeyAction =
  | 'edit'
  | 'navigate'
  | 'activate'
  | 'block'
  | 'close'
  | 'ignore';

export interface SelectFilterKeyContext {
  hasActiveItem: boolean;
  hasValue: boolean;
}

/**
 * Decides what a key does while the filter input owns the keyboard in a vertical filterable select.
 * Direct port of upstream `getFilterKeyAction` for `orientation: 'vertical', activeItemOpensSubmenu: false`.
 */
export function getSelectFilterKeyAction(
  event: Pick<KeyboardEvent, 'key' | 'which' | 'shiftKey' | 'ctrlKey' | 'altKey' | 'metaKey'>,
  context: SelectFilterKeyContext,
): SelectFilterKeyAction {
  const { hasActiveItem, hasValue } = context;
  const { key } = event;
  // Enter that commits an IME composition belongs to the input, not the list.
  if (event.which === 229) {
    return 'ignore';
  }
  if (key === 'Tab') {
    return event.shiftKey ? 'close' : 'ignore';
  }
  // Without a highlighted item, Enter must not submit a surrounding form.
  if (key === 'Enter') {
    return hasActiveItem ? 'activate' : 'block';
  }

  const isArrow = key.startsWith('Arrow');
  const isBoundary = key === 'Home' || key === 'End';

  // Modified arrows and boundary keys are text-editing commands.
  if (event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) {
    return isArrow || isBoundary || key.length === 1 ? 'edit' : 'navigate';
  }
  // Space types into a non-empty input, and otherwise acts on the highlighted item.
  if (key === ' ' && !hasValue) {
    return hasActiveItem ? 'activate' : 'block';
  }
  // Characters stay out of parent handlers such as typeahead.
  if (key.length === 1) {
    return 'edit';
  }
  // Home and End move the caret while the input has text, and jump to the ends of the list
  // otherwise once an item is highlighted.
  if (isBoundary) {
    return hasActiveItem && !hasValue ? 'navigate' : 'edit';
  }
  if (!isArrow) {
    return 'navigate';
  }

  // Vertical list: ArrowUp and ArrowDown navigate; ArrowLeft and ArrowRight move the caret.
  if (key === 'ArrowDown' || key === 'ArrowUp') {
    return 'navigate';
  }

  return hasValue ? 'edit' : 'navigate';
}

export interface CreateSelectFilterKeyDownParams {
  store: SelectStore;
  getHasValue: () => boolean;
  onTypingKey?: () => void;
}

/**
 * Routes keys for a filterable select's input, which holds real focus while the list is navigated
 * with `aria-activedescendant`. Direct port of upstream `useSelectFilterKeyDown`.
 */
export function createSelectFilterKeyDown(
  params: CreateSelectFilterKeyDownParams,
): (event: KeyboardEvent) => void {
  const { store, getHasValue, onTypingKey } = params;

  return function handleSelectFilterKeyDown(event: KeyboardEvent): void {
    // Like a plain select, ignore keys while the popup animates out with the input still focused.
    if (!store.open) {
      return;
    }

    const activeItem = store.highlightedElement;
    const action = getSelectFilterKeyAction(event, {
      hasActiveItem: activeItem != null,
      hasValue: getHasValue(),
    });

    switch (action) {
      case 'edit': {
        event.stopPropagation();
        // Typing ends pointer modality, so a result change that moves the highlighted option out
        // from under a resting pointer doesn't clear the highlight.
        if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          store.pointerModality = false;
          onTypingKey?.();
        }
        break;
      }
      case 'navigate': {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          event.stopPropagation();
          store.moveHighlight(event.key === 'ArrowDown' ? 1 : -1, false, REASONS.keyboard, event);
          return;
        }
        if (event.key === 'Home') {
          event.preventDefault();
          event.stopPropagation();
          store.moveHighlight('first', false, REASONS.keyboard, event);
          return;
        }
        if (event.key === 'End') {
          event.preventDefault();
          event.stopPropagation();
          store.moveHighlight('last', false, REASONS.keyboard, event);
          return;
        }
        break;
      }
      case 'activate': {
        event.preventDefault();
        if (activeItem) {
          dispatchClickWithModifiers(activeItem, event);
        }
        break;
      }
      case 'block': {
        stopEvent(event);
        break;
      }
      case 'close': {
        // Mirror the plain select: Shift+Tab closes the popup and returns focus to the trigger.
        stopEvent(event);
        const details = createChangeEventDetails(REASONS.focusOut, event);
        store.setOpen(false, details);
        if (!details.isCanceled) {
          store.triggerElement?.focus();
        }
        break;
      }
      default:
        break;
    }
  };
}
