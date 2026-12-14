import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ScrollAreaCornerHost from './__fixtures__/ScrollAreaCornerHost.svelte';

describe('<ScrollArea.Corner /> (browser)', () => {
  describe('interactions', () => {
    it('should apply correct corner size when both scrollbars are present', async () => {
      const { getByTestId } = await render(ScrollAreaCornerHost, { mode: 'browser-size' });

      await expect
        .poll(() => {
          const corner = getByTestId('corner').query();
          if (!corner) return null;
          const style = getComputedStyle(corner);
          return {
            width: style.getPropertyValue('--scroll-area-corner-width'),
            height: style.getPropertyValue('--scroll-area-corner-height'),
          };
        })
        .toEqual({ width: '10px', height: '10px' });
    });
  });
});
