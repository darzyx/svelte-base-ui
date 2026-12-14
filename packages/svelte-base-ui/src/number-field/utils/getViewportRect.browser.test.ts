import { expect, vi, describe, beforeEach, afterEach, it } from 'vitest';
import { getViewportRect } from './getViewportRect.js';

describe('getViewportRect (browser)', () => {
  let element: HTMLElement;

  beforeEach(() => {
    element = document.createElement('div');
    element.style.cssText = 'position:fixed;left:100px;top:100px;width:20px;height:20px';
    document.body.appendChild(element);
  });

  afterEach(() => {
    element.remove();
  });

  it('uses the visual viewport when no teleport distance is set', () => {
    const visualViewport = window.visualViewport;
    if (!visualViewport) {
      throw new Error('Expected visualViewport in a browser test.');
    }

    const spies = [
      vi.spyOn(visualViewport, 'offsetLeft', 'get').mockReturnValue(7),
      vi.spyOn(visualViewport, 'offsetTop', 'get').mockReturnValue(11),
      vi.spyOn(visualViewport, 'width', 'get').mockReturnValue(300),
      vi.spyOn(visualViewport, 'height', 'get').mockReturnValue(400),
    ];

    try {
      expect(getViewportRect(undefined, element)).toEqual({
        left: 7,
        top: 11,
        right: 307,
        bottom: 411,
      });
    } finally {
      spies.forEach((spy) => spy.mockRestore());
    }
  });
});
