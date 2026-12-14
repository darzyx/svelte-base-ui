import { describe, expect, it } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { Tooltip } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import Tier3Host from './__fixtures__/Tier3Host.svelte';

describe('<Tooltip />', () => {
  describeConformance(Tooltip.Trigger, () => ({
    refInstanceof: HTMLButtonElement,
    wrapper: Tooltip.Root,
  }));

  it('closes on blur after focus open', async () => {
    const { getByTestId, queryByTestId } = render(Tier3Host, { mode: 'tooltip', delay: 0 });
    const trigger = getByTestId('tooltip-trigger');

    await fireEvent.focus(trigger);
    await tick();
    expect(getByTestId('tooltip-popup')).toBeInTheDocument();

    await fireEvent.blur(trigger);
    await waitFor(() => {
      expect(queryByTestId('tooltip-popup')).toBeNull();
    });
  });
});
