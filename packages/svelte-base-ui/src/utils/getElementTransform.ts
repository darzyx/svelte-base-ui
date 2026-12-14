import { ownerWindow } from './owner.js';

export function getElementTransform(
  element: HTMLElement,
  computedStyle?: CSSStyleDeclaration,
): { x: number; y: number; scale: number } {
  const transform = (computedStyle ?? ownerWindow(element).getComputedStyle(element)).transform;
  let translateX = 0;
  let translateY = 0;
  let scale = 1;

  if (transform && transform !== 'none') {
    const matrix = transform.match(/matrix(?:3d)?\(([^)]+)\)/);
    if (matrix?.[1]) {
      const values = matrix[1].split(', ').map(parseFloat);
      if (values.length === 6) {
        translateX = values[4] ?? 0;
        translateY = values[5] ?? 0;
        scale = Math.sqrt((values[0] ?? 1) ** 2 + (values[1] ?? 0) ** 2);
      } else if (values.length === 16) {
        translateX = values[12] ?? 0;
        translateY = values[13] ?? 0;
        scale = values[0] ?? 1;
      }
    }
  }

  return { x: translateX, y: translateY, scale };
}
