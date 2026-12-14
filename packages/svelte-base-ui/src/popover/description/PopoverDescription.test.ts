import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Popover } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import PopoverPartWrapper from '../__fixtures__/PopoverPartWrapper.svelte';
import PopoverDescriptionHost from './__fixtures__/PopoverDescriptionHost.svelte';

describe('<Popover.Description />', () => {
  describeConformance(Popover.Description, () => ({
    refInstanceof: window.HTMLParagraphElement,
    wrapper: PopoverPartWrapper,
    wrapperProps: { level: 'popup' },
    skipHydration: true,
  }));

  it('describes the popup element with its id', async () => {
    render(PopoverDescriptionHost);

    const id = document.querySelector('p')?.id;
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-describedby', id);
  });
});
