import { describe, expect, it } from 'vitest';
import { getCssDimensions } from './getCssDimensions.js';

describe('getCssDimensions (browser)', () => {
  it('reads the CSS size of an SVG element', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '80');
    svg.setAttribute('height', '24');
    document.body.appendChild(svg);

    try {
      expect(getCssDimensions(svg)).toEqual({ width: 80, height: 24 });
    } finally {
      svg.remove();
    }
  });
});
