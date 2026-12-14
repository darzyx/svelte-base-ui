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
});
