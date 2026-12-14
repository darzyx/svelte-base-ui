import { expect, describe, beforeEach, afterEach, it } from 'vitest';
import { getViewportRect } from './getViewportRect.js';

describe('getViewportRect', () => {
  let element: HTMLElement;

  beforeEach(() => {
    element = document.createElement('div');
    element.style.cssText = 'position:fixed;left:100px;top:100px;width:20px;height:20px';
    document.body.appendChild(element);
  });

  afterEach(() => {
    element.remove();
  });

  it('pads the element rect by half the teleport distance', () => {
    const rect = element.getBoundingClientRect();

    expect(getViewportRect(100, element)).toEqual({
      left: rect.left - 50,
      top: rect.top - 50,
      right: rect.right + 50,
      bottom: rect.bottom + 50,
    });
  });

  it('collapses to the element rect for a zero teleport distance', () => {
    const rect = element.getBoundingClientRect();

    expect(getViewportRect(0, element)).toEqual({
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
    });
  });

  it('falls back to the document element without a visual viewport', () => {
    expect(window.visualViewport).toBe(undefined);

    expect(getViewportRect(undefined, element)).toEqual({
      left: 0,
      top: 0,
      right: document.documentElement.clientWidth,
      bottom: document.documentElement.clientHeight,
    });
  });
});
