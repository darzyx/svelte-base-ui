import { clamp } from '../utils/clamp.js';
import { ownerWindow } from '../utils/owner.js';
import { platform } from '../utils/platform/index.js';
import type { StyleProperties } from '../types/index.js';

export const SCROLL_EDGE_TOLERANCE_PX = 1;

export function getMaxScrollOffset(scrollSize: number, clientSize: number): number {
  return Math.max(0, scrollSize - clientSize);
}

export function normalizeScrollOffset(value: number, max: number): number {
  if (max <= 0) {
    return 0;
  }

  const clamped = clamp(value, 0, max);
  const startDistance = clamped;
  const endDistance = max - clamped;
  const withinStartTolerance = startDistance <= SCROLL_EDGE_TOLERANCE_PX;
  const withinEndTolerance = endDistance <= SCROLL_EDGE_TOLERANCE_PX;

  if (withinStartTolerance && withinEndTolerance) {
    return startDistance <= endDistance ? 0 : max;
  }

  if (withinStartTolerance) {
    return 0;
  }

  if (withinEndTolerance) {
    return max;
  }

  return clamped;
}

interface ElementBounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

// Tolerance around the element bounds so a fast click whose pointer drifts slightly
// during press-release isn't mistaken for a drag-off-and-release cancellation.
const BOUNDARY_OFFSET = 5;

export function getPseudoElementBounds(element: HTMLElement): ElementBounds {
  const elementRect = element.getBoundingClientRect();
  const win = ownerWindow(element);

  // Avoid "Not implemented: window.getComputedStyle(elt, pseudoElt)" in jsdom.
  if (platform.env.jsdom) {
    return elementRect;
  }

  const beforeStyles = win.getComputedStyle(element, '::before');
  const afterStyles = win.getComputedStyle(element, '::after');

  const hasPseudoElements = beforeStyles.content !== 'none' || afterStyles.content !== 'none';

  if (!hasPseudoElements) {
    return elementRect;
  }

  const beforeWidth = parseFloat(beforeStyles.width) || 0;
  const beforeHeight = parseFloat(beforeStyles.height) || 0;
  const afterWidth = parseFloat(afterStyles.width) || 0;
  const afterHeight = parseFloat(afterStyles.height) || 0;

  const totalWidth = Math.max(elementRect.width, beforeWidth, afterWidth);
  const totalHeight = Math.max(elementRect.height, beforeHeight, afterHeight);

  const widthDiff = totalWidth - elementRect.width;
  const heightDiff = totalHeight - elementRect.height;

  return {
    left: elementRect.left - widthDiff / 2,
    right: elementRect.right + widthDiff / 2,
    top: elementRect.top - heightDiff / 2,
    bottom: elementRect.bottom + heightDiff / 2,
  };
}

export function isMouseWithinBounds(event: MouseEvent, element: HTMLElement): boolean {
  const bounds = getPseudoElementBounds(element);

  return (
    event.clientX >= bounds.left - BOUNDARY_OFFSET &&
    event.clientX <= bounds.right + BOUNDARY_OFFSET &&
    event.clientY >= bounds.top - BOUNDARY_OFFSET &&
    event.clientY <= bounds.bottom + BOUNDARY_OFFSET
  );
}

export function clearStyles(
  element: HTMLElement | null,
  originalStyles: Record<string, string>,
): void {
  if (element) {
    for (const [key, value] of Object.entries(originalStyles)) {
      (element.style as any)[key] = value;
    }
  }
}

export const LIST_FUNCTIONAL_STYLES: StyleProperties = {
  position: 'relative',
  maxHeight: '100%',
  overflowX: 'hidden',
  overflowY: 'auto',
};

export function getDefaultLabelId(id: string | null | undefined): string | undefined {
  return id == null ? undefined : `${id}-label`;
}

export function resolveAriaLabelledBy(
  fieldLabelId: string | undefined,
  localLabelId: string | undefined,
): string | undefined {
  return fieldLabelId ?? localLabelId;
}

export const SelectSeparatorDataAttributes = {
  orientation: 'data-orientation',
} as const;
