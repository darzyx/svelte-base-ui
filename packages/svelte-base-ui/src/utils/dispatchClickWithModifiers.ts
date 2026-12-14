import { ownerWindow } from './owner.js';

interface ModifierState {
  shiftKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  metaKey: boolean;
}

export function dispatchClickWithModifiers(
  target: Element,
  sourceEvent: ModifierState,
  {
    detail = 0,
    pointerType = '',
  }: { detail?: number | undefined; pointerType?: string | undefined } = {},
): void {
  const win = ownerWindow(target);
  const EventCtor = win.PointerEvent ?? win.MouseEvent;
  target.dispatchEvent(
    new EventCtor('click', {
      bubbles: true,
      cancelable: true,
      composed: true,
      detail,
      pointerType,
      shiftKey: sourceEvent.shiftKey,
      ctrlKey: sourceEvent.ctrlKey,
      altKey: sourceEvent.altKey,
      metaKey: sourceEvent.metaKey,
    }),
  );
}
