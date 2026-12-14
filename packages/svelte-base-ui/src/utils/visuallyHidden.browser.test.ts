import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import VisuallyHiddenHost from './__fixtures__/VisuallyHiddenHost.svelte';

describe('visuallyHidden', () => {
  afterEach(() => {
    cleanup();
  });

  it.each([
    ['ltr', 'ltr'],
    ['ltr', 'rtl'],
    ['rtl', 'ltr'],
    ['rtl', 'rtl'],
  ] as const)(
    'does not overflow a %s scroller with %s content',
    async (scrollerDirection, contentDirection) => {
      render(VisuallyHiddenHost, {
        props: { scrollerDirection, contentDirection },
      });

      const scroller = screen.getByTestId('scroller');
      expect(scroller.scrollWidth).toBe(scroller.clientWidth);
    },
  );
});
