import { afterEach, describe, expect, it, vi } from 'vitest';
import { getPseudoElementBounds, isMouseWithinBounds } from './utils.js';

function createElementWithRect(rect: DOMRectInit): HTMLDivElement {
  const element = document.createElement('div');
  const left = rect.x ?? 0;
  const top = rect.y ?? 0;
  const width = rect.width ?? 0;
  const height = rect.height ?? 0;
  const domRect = {
    x: left,
    y: top,
    left,
    top,
    right: left + width,
    bottom: top + height,
    width,
    height,
    toJSON() {
      return this;
    },
  } as DOMRect;
  element.getBoundingClientRect = () => domRect;
  return element;
}

describe('getPseudoElementBounds', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does not read pseudo-element styles in jsdom', () => {
    const element = createElementWithRect({ x: 100, y: 50, width: 20, height: 10 });
    const getComputedStyleSpy = vi.spyOn(window, 'getComputedStyle');

    expect(getPseudoElementBounds(element)).toMatchObject({
      left: 100,
      right: 120,
      top: 50,
      bottom: 60,
    });
    expect(getComputedStyleSpy).not.toHaveBeenCalled();
  });

  it('allows up to 5px of mouse drift around element bounds', () => {
    const element = createElementWithRect({ x: 100, y: 50, width: 20, height: 10 });

    const within = (clientX: number, clientY: number) =>
      isMouseWithinBounds(new MouseEvent('mouseup', { clientX, clientY }), element);

    // Left edge
    expect(within(95, 55)).toBe(true);
    expect(within(94, 55)).toBe(false);
    // Right edge
    expect(within(125, 55)).toBe(true);
    expect(within(126, 55)).toBe(false);
    // Top edge
    expect(within(110, 45)).toBe(true);
    expect(within(110, 44)).toBe(false);
    // Bottom edge
    expect(within(110, 65)).toBe(true);
    expect(within(110, 66)).toBe(false);
  });
});
