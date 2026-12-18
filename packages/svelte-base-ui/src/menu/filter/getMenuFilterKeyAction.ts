import { isHTMLElement } from '@floating-ui/utils/dom';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import { stopEvent } from '../../floating/utils/event.js';
import { dispatchClickWithModifiers } from '../../utils/dispatchClickWithModifiers.js';
import { ownerWindow } from '../../utils/owner.js';
import type { MenuSubmenuRootContextValue } from '../MenuContext.svelte.js';
import type { MenuStore } from '../store/MenuStore.svelte.js';
import type { MenuOrientation } from '../types.js';
import {
  isCrossOrientationCloseKey,
  isCrossOrientationOpenKey,
  isMainOrientationKey,
  isMainOrientationToEndKey,
} from './moveHighlightFrom.js';

export type MenuFilterKeyAction =
  /** Native text editing in the input; list navigation and parent handlers stay out of it. */
  | 'edit'
  /** The menu's list navigation handles the key. */
  | 'navigate'
  /** A horizontal list is entered from the input with a vertical arrow. */
  | 'enter-list'
  /** The highlighted item handles the key, which opens or closes its submenu. */
  | 'submenu'
  /** The highlighted item is activated. */
  | 'activate'
  /** The key does nothing, not even its default action. */
  | 'block'
  /** The popup closes and focus returns to where it came from. */
  | 'close'
  /** The key belongs to an IME composition or leaves the popup (Tab). */
  | 'ignore';

export interface MenuFilterKeyContext {
  orientation: MenuOrientation;
  rtl: boolean;
  /** Whether an item is highlighted. */
  hasActiveItem: boolean;
  /** Whether the highlighted item opens a submenu. */
  activeItemOpensSubmenu: boolean;
  /** Whether the input has text. */
  hasValue: boolean;
  /** Whether the caret is collapsed at the start of the text. */
  caretAtStart?: boolean | undefined;
  /** Whether the caret is collapsed at the end of the text. */
  caretAtEnd?: boolean | undefined;
}

/**
 * Decides what a key does while the filter input owns the keyboard.
 */
export function getMenuFilterKeyAction(
  event: Pick<KeyboardEvent, 'key' | 'which' | 'shiftKey' | 'ctrlKey' | 'altKey' | 'metaKey'>,
  context: MenuFilterKeyContext,
): MenuFilterKeyAction {
  const {
    orientation,
    rtl,
    hasActiveItem,
    activeItemOpensSubmenu,
    hasValue,
    caretAtStart = !hasValue,
    caretAtEnd = !hasValue,
  } = context;
  const { key } = event;
  // Enter that commits an IME composition belongs to the input, not the list.
  if (event.which === 229) {
    return 'ignore';
  }
  if (key === 'Tab') {
    return event.shiftKey ? 'close' : 'ignore';
  }
  if (key === 'Enter') {
    return hasActiveItem ? 'activate' : 'navigate';
  }

  const isArrow = key.startsWith('Arrow');
  const isBoundary = key === 'Home' || key === 'End';

  // Modified arrows and boundary keys are text-editing commands (extend the selection, move by
  // word or to a text boundary), like a modified character.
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

  if (isMainOrientationKey(key, orientation)) {
    // Left and Right move the caret of a non-empty input while nothing is highlighted.
    return orientation === 'horizontal' && !hasActiveItem && hasValue ? 'edit' : 'navigate';
  }

  const isOpenKey = isCrossOrientationOpenKey(key, orientation, rtl);

  if (orientation === 'vertical') {
    // Left and Right move the caret within the text. Past its edge they act as they would in an
    // empty input: a highlighted submenu trigger takes them, and otherwise they can close a
    // submenu.
    if (hasValue && !(isOpenKey ? caretAtEnd : caretAtStart)) {
      return 'edit';
    }
    return activeItemOpensSubmenu ? 'submenu' : 'navigate';
  }

  // A highlighted submenu trigger takes the cross-axis keys to open or close its submenu.
  if (
    activeItemOpensSubmenu &&
    (isOpenKey || isCrossOrientationCloseKey(key, orientation, rtl))
  ) {
    return 'submenu';
  }
  if (!hasActiveItem) {
    return 'enter-list';
  }
  return hasValue ? 'edit' : 'navigate';
}

export interface CreateMenuFilterKeyDownParams {
  store: MenuStore<any>;
  getRtl: () => boolean;
  getHasValue: () => boolean;
  submenuContext?: MenuSubmenuRootContextValue | null;
  onTypingKey?: () => void;
}

/**
 * Routes keys for a filterable menu's input, which holds real focus while the list is navigated
 * with `aria-activedescendant`.
 */
export function createMenuFilterKeyDown(
  params: CreateMenuFilterKeyDownParams,
): (event: KeyboardEvent) => void {
  const { store, getRtl, getHasValue, submenuContext, onTypingKey } = params;

  return function handleFilterKeyDown(event: KeyboardEvent): void {
    // Like a plain menu, ignore keys while the popup animates out with the input still focused.
    if (!store.open) {
      return;
    }

    const orientation = store.orientation;
    const rtl = getRtl();
    const activeItem = store.highlightedElement;
    const input = store.virtualFocusElement as HTMLInputElement | null;
    const caretCollapsed = input != null && input.selectionStart === input.selectionEnd;
    const action = getMenuFilterKeyAction(event, {
      orientation,
      rtl,
      hasActiveItem: activeItem != null,
      activeItemOpensSubmenu: activeItem?.hasAttribute('aria-haspopup') ?? false,
      hasValue: getHasValue(),
      caretAtStart: caretCollapsed && input.selectionStart === 0,
      caretAtEnd: caretCollapsed && input.selectionEnd === input.value.length,
    });

    switch (action) {
      case 'edit': {
        event.stopPropagation();
        if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          onTypingKey?.();
        }
        break;
      }
      case 'navigate': {
        if (isMainOrientationKey(event.key, orientation)) {
          event.preventDefault();
          event.stopPropagation();
          const delta = isMainOrientationToEndKey(event.key, orientation, rtl) ? 1 : -1;
          store.moveHighlight(delta, false, false, REASONS.keyboard, event);
          return;
        }
        if (event.key === 'Home') {
          event.preventDefault();
          event.stopPropagation();
          store.moveHighlight('first', false, false, REASONS.keyboard, event);
          return;
        }
        if (event.key === 'End') {
          event.preventDefault();
          event.stopPropagation();
          store.moveHighlight('last', false, false, REASONS.keyboard, event);
          return;
        }
        if (event.key === 'Escape') {
          // Let Escape reach document-level dismiss handler so normal Escape closing runs.
          return;
        }
        // Cross-axis close key on an empty input: let it bubble to popup / submenu handler.
        break;
      }
      case 'enter-list': {
        event.stopPropagation();
        const items = store.getFocusableItems();
        const target =
          event.key === 'ArrowDown' ? items[0]?.element : items[items.length - 1]?.element;
        if (target) {
          event.preventDefault();
          store.setHighlightedElement(target, false, false, REASONS.keyboard, event);
          target.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
        }
        break;
      }
      case 'submenu': {
        stopEvent(event);
        if (activeItem) {
          const KeyboardEventConstructor = ownerWindow(activeItem).KeyboardEvent;
          activeItem.dispatchEvent(
            new KeyboardEventConstructor(event.type, {
              key: event.key,
              code: event.code,
              bubbles: true,
              cancelable: true,
              shiftKey: event.shiftKey,
              ctrlKey: event.ctrlKey,
              altKey: event.altKey,
              metaKey: event.metaKey,
            }),
          );
        }
        break;
      }
      case 'activate': {
        event.preventDefault();
        if (activeItem) {
          const isDisabled =
            activeItem.getAttribute('aria-disabled') === 'true' ||
            activeItem.hasAttribute('disabled');
          if (!isDisabled) {
            dispatchClickWithModifiers(activeItem, event);
          }
        }
        break;
      }
      case 'block': {
        stopEvent(event);
        break;
      }
      case 'close': {
        stopEvent(event);
        const returnElement =
          (store.nested && submenuContext?.getReturnElement?.()) || store.activeTriggerElement;
        const details = createChangeEventDetails(REASONS.focusOut, event);
        store.setOpen(false, details);
        if (!details.isCanceled && isHTMLElement(returnElement)) {
          returnElement.focus();
        }
        break;
      }
      default:
        break;
    }
  };
}
