import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Popover } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import PopoverPartWrapper from '../__fixtures__/PopoverPartWrapper.svelte';
import PopoverTitleHost from './__fixtures__/PopoverTitleHost.svelte';

describe('<Popover.Title />', () => {
  describeConformance(Popover.Title, () => ({
    refInstanceof: window.HTMLHeadingElement,
    wrapper: PopoverPartWrapper,
    wrapperProps: { level: 'popup' },
    skipHydration: true,
  }));

  it('labels the popup element with its id', async () => {
    render(PopoverTitleHost);

    const id = document.querySelector('h2')?.id;
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-labelledby', id);
  });
});
