import { describe, expect, it } from 'vitest';
import { getPseudoElementBounds } from './utils.js';

describe('getPseudoElementBounds (browser)', () => {
  it('includes pseudo-element bounds in browsers', () => {
    const style = document.createElement('style');
    style.textContent = `
      .pseudo-element-bounds-test {
        position: absolute;
        left: 100px;
        top: 50px;
        width: 20px;
        height: 10px;
      }

      .pseudo-element-bounds-test::before {
        content: "";
        display: block;
        width: 40px;
        height: 30px;
      }
    `;

    const element = document.createElement('div');
    element.className = 'pseudo-element-bounds-test';

    document.head.appendChild(style);
    document.body.appendChild(element);

    try {
      expect(getPseudoElementBounds(element)).toEqual({
        left: 90,
        right: 130,
        top: 40,
        bottom: 70,
      });
    } finally {
      element.remove();
      style.remove();
    }
  });
});
