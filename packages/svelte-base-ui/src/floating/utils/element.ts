import { getComputedStyle, isElement, isHTMLElement } from '@floating-ui/utils/dom';
import { platform } from '../../utils/platform/index.js';
import { activeElement, closest, contains, getTarget } from '../../utils/shadowDom.js';
import { FOCUSABLE_ATTRIBUTE, TYPEABLE_SELECTOR } from './constants.js';
import type { PopupTriggerMap } from '../../utils/popups/popupTriggerMap.js';

export { activeElement, closest, contains, getTarget };

export const TRIGGER_DISABLED_ATTR = 'data-trigger-disabled';

export function isElementVisible(
  element: Element | null,
  computedStyle?: CSSStyleDeclaration,
): boolean {
  if (!element || !element.isConnected) {
    return false;
  }
  const styles = computedStyle ?? getComputedStyle(element);
  if (styles.visibility === 'hidden' || styles.visibility === 'collapse') {
    return false;
  }
  if (
    typeof (element as Element & { checkVisibility?: () => boolean }).checkVisibility === 'function'
  ) {
    return (element as Element & { checkVisibility: () => boolean }).checkVisibility();
  }
  return styles.display !== 'none' && styles.display !== 'contents';
}

export function isTargetInsideEnabledTrigger(
  target: EventTarget | null,
  triggerElements: PopupTriggerMap,
): boolean {
  if (!isElement(target)) {
    return false;
  }

  const targetElement = target as Element;

  if (triggerElements.hasElement(targetElement)) {
    return !targetElement.hasAttribute(TRIGGER_DISABLED_ATTR);
  }

  for (const [, trigger] of triggerElements.entries()) {
    if (contains(trigger, targetElement)) {
      return !trigger.hasAttribute(TRIGGER_DISABLED_ATTR);
    }
  }

  return false;
}

export function isEventTargetWithin(event: Event, node: Node | null | undefined): boolean {
  if (node == null) {
    return false;
  }

  if ('composedPath' in event && typeof event.composedPath === 'function') {
    return event.composedPath().includes(node);
  }

  const target = (event as Event).target;
  return target != null && contains(node as Element, target as Element);
}

export function isEventFromCurrentTarget(event: Event): boolean {
  return (
    event.target === event.currentTarget ||
    isEventTargetWithin(event, event.currentTarget as Node | null)
  );
}

export function isRootElement(element: Element): boolean {
  return element.matches('html,body');
}

export function isTypeableElement(element: unknown): boolean {
  return isHTMLElement(element) && element.matches(TYPEABLE_SELECTOR);
}

export function isInteractiveElement(element: Element | null, boundary?: Element | null): boolean {
  const interactiveElement = closest(
    element,
    `button,a[href],[role="button"],select,[tabindex]:not([tabindex="-1"]),${TYPEABLE_SELECTOR}`,
  );

  if (!interactiveElement) {
    return false;
  }

  if (!boundary) {
    return true;
  }

  return interactiveElement !== boundary && contains(boundary, interactiveElement);
}

export function isTypeableCombobox(element: Element | null): boolean {
  if (!element) {
    return false;
  }
  return element.getAttribute('role') === 'combobox' && isTypeableElement(element);
}

export function matchesFocusVisible(element: Element | null): boolean {
  if (!element || platform.env.jsdom) {
    return true;
  }
  try {
    return element.matches(':focus-visible');
  } catch {
    return true;
  }
}

export function getFloatingFocusElement(
  floatingElement: HTMLElement | null | undefined,
): HTMLElement | null {
  if (!floatingElement) {
    return null;
  }
  return floatingElement.hasAttribute(FOCUSABLE_ATTRIBUTE)
    ? floatingElement
    : (floatingElement.querySelector<HTMLElement>(`[${FOCUSABLE_ATTRIBUTE}]`) ?? floatingElement);
}
