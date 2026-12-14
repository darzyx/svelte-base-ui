import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import { ScrollArea } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ScrollAreaCornerHost from './__fixtures__/ScrollAreaCornerHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<ScrollArea.Corner />', () => {
  describeConformance(ScrollArea.Corner, () => ({
    refInstanceof: HTMLDivElement,
    wrapper: ScrollAreaCornerHost,
    wrapperProps: { mode: 'wrapper' },
    // Corner stays unmounted during SSR until client layout measurement confirms dual-axis overflow.
    skipHydration: true,
  }));

  it('is hidden from the accessibility tree by default', async () => {
    render(ScrollAreaCornerHost, { mode: 'aria-hidden', overrideAriaHidden: false });

    expect(await screen.findByTestId('corner')).toHaveAttribute('aria-hidden', 'true');
  });

  it('allows overriding aria-hidden', async () => {
    render(ScrollAreaCornerHost, { mode: 'aria-hidden', overrideAriaHidden: true });

    expect(await screen.findByTestId('corner')).not.toHaveAttribute('aria-hidden');
  });
});
