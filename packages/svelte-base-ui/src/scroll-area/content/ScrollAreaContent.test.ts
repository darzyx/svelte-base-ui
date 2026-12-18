import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import { ScrollArea } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ScrollAreaContentHost from './__fixtures__/ScrollAreaContentHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<ScrollArea.Content />', () => {
  describeConformance(ScrollArea.Content, () => ({
    refInstanceof: HTMLDivElement,
    wrapper: ScrollAreaContentHost,
    wrapperProps: { mode: 'wrapper' },
  }));

  it('throws a descriptive error when rendered outside <ScrollArea.Viewport>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(ScrollAreaContentHost, { mode: 'outside-viewport' })).toThrow(
        'Base UI: ScrollAreaViewportContext missing. ScrollAreaViewport parts must be placed within <ScrollArea.Viewport>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('supports a custom content renderer that does not forward its ref', () => {
    render(ScrollAreaContentHost, { mode: 'no-ref-renderer' });

    expect(screen.getByTestId('content')).toBeInTheDocument();
  });

  it('renders the overflow CSS variable reset that WebKit applies to the content', () => {
    render(ScrollAreaContentHost, { mode: 'webkit-reset' });

    expect(screen.getByTestId('content')).toHaveClass('base-ui-scroll-area-content');
    const styles = Array.from(
      document.querySelectorAll('style'),
      (element) => element.textContent,
    ).join('');
    expect(styles).toContain(
      '@supports (-webkit-backdrop-filter:none){@layer{.base-ui-scroll-area-content{' +
        '--scroll-area-overflow-x-start:initial;--scroll-area-overflow-x-end:initial;' +
        '--scroll-area-overflow-y-start:initial;--scroll-area-overflow-y-end:initial}}}',
    );
  });
});
