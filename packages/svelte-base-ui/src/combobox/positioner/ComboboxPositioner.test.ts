import { expect, describe, it } from 'vitest';
import { render } from '@testing-library/svelte';
import { Combobox } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ComboboxConformanceWrapper from '../__fixtures__/ComboboxConformanceWrapper.svelte';
import PositionerHost from './__fixtures__/PositionerHost.svelte';

describe('<Combobox.Positioner />', () => {
  it('should not lock body scroll when controlled value={[]} triggers a re-render', async () => {
    document.body.removeAttribute('style');
    document.documentElement.removeAttribute('style');

    const { unmount } = render(PositionerHost, { mode: 'rerender-scroll-lock' });
    await Promise.resolve();
    await Promise.resolve();

    const bodyOverflowX = document.body.style.overflowX;
    const bodyOverflowY = document.body.style.overflowY;
    const htmlOverflowX = document.documentElement.style.overflowX;
    const htmlOverflowY = document.documentElement.style.overflowY;

    unmount();
    document.body.removeAttribute('style');
    document.documentElement.removeAttribute('style');

    expect(bodyOverflowX).not.toBe('hidden');
    expect(bodyOverflowY).not.toBe('hidden');
    expect(htmlOverflowX).not.toBe('hidden');
    expect(htmlOverflowY).not.toBe('hidden');
  });

  describeConformance(Combobox.Positioner, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: ComboboxConformanceWrapper,
    wrapperProps: { mode: 'root-portal' },
    skipHydration: true, // Portal does not render on SSR
  }));
});
