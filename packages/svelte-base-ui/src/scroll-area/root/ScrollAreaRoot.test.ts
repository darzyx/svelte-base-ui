import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { ScrollArea } from '../index.js';
import { SCROLL_TIMEOUT } from '../constants.js';
import { describeConformance } from '../../test/describeConformance.js';
import ScrollAreaRootHost from './__fixtures__/ScrollAreaRootHost.svelte';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('<ScrollArea.Root />', () => {
  describeConformance(ScrollArea.Root, () => ({
    refInstanceof: HTMLDivElement,
  }));

  describe('data-scrolling attribute', () => {
    it('adds [data-scrolling] attribute when viewport is scrolled', async () => {
      vi.useFakeTimers();

      render(ScrollAreaRootHost, { mode: 'data-scrolling' });

      const root = screen.getByTestId('root');
      const viewport = screen.getByTestId('viewport');

      expect(root).not.toHaveAttribute('data-scrolling');

      await fireEvent.pointerEnter(viewport);
      await fireEvent.scroll(viewport, { target: { scrollTop: 1 } });

      expect(root).toHaveAttribute('data-scrolling', '');

      await vi.advanceTimersByTimeAsync(SCROLL_TIMEOUT);

      expect(root).not.toHaveAttribute('data-scrolling');

      await fireEvent.pointerEnter(viewport);
      await fireEvent.scroll(viewport, { target: { scrollLeft: 1 } });

      expect(root).toHaveAttribute('data-scrolling', '');

      await vi.advanceTimersByTimeAsync(SCROLL_TIMEOUT);

      expect(root).not.toHaveAttribute('data-scrolling');
    });
  });
});
