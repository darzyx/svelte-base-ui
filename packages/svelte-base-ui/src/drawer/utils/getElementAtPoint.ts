type ElementFromPointRoot = Node & Partial<Pick<Document, 'elementFromPoint'>>;

/**
 * Queries `elementFromPoint` on a document or shadow root so shadow DOM targets
 * are not retargeted to the shadow host.
 */
export function getElementAtPoint(
  root: ElementFromPointRoot | null | undefined,
  x: number,
  y: number,
): Element | null {
  return typeof root?.elementFromPoint === 'function' ? root.elementFromPoint(x, y) : null;
}
