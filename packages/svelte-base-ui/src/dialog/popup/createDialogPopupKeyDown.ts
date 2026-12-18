import { COMPOSITE_KEYS } from '../../internals/composite/composite.js';
import {
  useCompositeRootContext,
  type CompositeRootContextValue,
} from '../../internals/composite/CompositeRootContext.svelte.js';
import { useMenuPositionerContext } from '../../menu/MenuContext.svelte.js';
import { closest, contains } from '../../utils/shadowDom.js';

const COMPOSITE_ROOT_SELECTOR = '[data-base-ui-composite-root]';
const FALLBACK_COMPOSITE_ROLE_SELECTOR =
  '[role="toolbar"],[role="tablist"],[role="radiogroup"],[role="menubar"],[role="menu"],[role="listbox"],[role="grid"]';

function isInsideCompositeRootDom(
  target: Element | null,
  compositeRoot: CompositeRootContextValue | undefined,
): boolean {
  if (!target) {
    return false;
  }
  if (closest(target, COMPOSITE_ROOT_SELECTOR) != null) {
    return true;
  }
  if (!compositeRoot) {
    return false;
  }
  if (closest(target, FALLBACK_COMPOSITE_ROLE_SELECTOR) != null) {
    return true;
  }
  return compositeRoot.elements.some(
    (el) =>
      el.parentElement != null &&
      el.parentElement !== el.ownerDocument.body &&
      contains(el.parentElement, target),
  );
}

export function createDialogPopupKeyDown() {
  let insideMenu = false;
  try {
    useMenuPositionerContext();
    insideMenu = true;
  } catch {
    insideMenu = false;
  }
  const compositeRoot = useCompositeRootContext(true);

  return function onkeydown(event: KeyboardEvent) {
    // Menus handle keys from portaled children. Composite roots only handle keys from their DOM.
    if (
      COMPOSITE_KEYS.has(event.key) &&
      (insideMenu ||
        isInsideCompositeRootDom(event.currentTarget as Element | null, compositeRoot))
    ) {
      event.stopPropagation();
    }
  };
}
