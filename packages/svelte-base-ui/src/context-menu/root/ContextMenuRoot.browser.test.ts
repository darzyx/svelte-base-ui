import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import ContextMenuRootHost from '../__fixtures__/ContextMenuRootHost.svelte';

describe('<ContextMenu.Root /> (browser)', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    cleanup();
  });

  describe('prop: collisionAvoidance', () => {
    it('flips to the opposite side when side: flip is set and there is no space', async () => {
      const viewportHeight = window.innerHeight;

      render(ContextMenuRootHost, {
        props: {
          scenario: 'collision-flip',
          open: true,
          collisionAvoidance: { side: 'flip' },
          popupStyle: 'width: 150px; height: 100px;',
          anchor: {
            getBoundingClientRect: () =>
              DOMRect.fromRect({
                width: 0,
                height: 0,
                x: 100,
                y: viewportHeight - 20,
              }),
          },
        },
      });

      const positioner = screen.getByTestId('positioner');

      await waitFor(() => {
        expect(positioner.getAttribute('data-side')).toBe('top');
      });
    });
  });
});
