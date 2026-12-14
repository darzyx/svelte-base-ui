import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Popover } from '../index.js';
import type { PopoverBackdropState } from '../types.js';
import { describeConformance } from '../../test/describeConformance.js';
import PopoverPartWrapper from '../__fixtures__/PopoverPartWrapper.svelte';
import PopoverBackdropHost from './__fixtures__/PopoverBackdropHost.svelte';

describe('<Popover.Backdrop />', () => {
  describeConformance(Popover.Backdrop, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: PopoverPartWrapper,
    wrapperProps: { level: 'root' },
  }));

  it.each([false, true])(
    'does not start an entry phase when initially open (controlled=%s)',
    async (controlled) => {
      const statuses = new Set<PopoverBackdropState['transitionStatus']>();

      render(PopoverBackdropHost, {
        scenario: 'initial-open',
        controlled,
        onStatus: (status: PopoverBackdropState['transitionStatus']) => statuses.add(status),
      });

      expect(statuses).toEqual(new Set([undefined]));
    },
  );

  it('sets `pointer-events: none` style on backdrop if opened by hover', async () => {
    const user = userEvent.setup();
    render(PopoverBackdropHost, { scenario: 'hover' });

    await user.hover(screen.getByText('Open'));

    expect(screen.getByTestId('backdrop').style.pointerEvents).toBe('none');
  });

  it('does not set `pointer-events: none` style on backdrop if opened by click', async () => {
    const user = userEvent.setup();
    render(PopoverBackdropHost, { scenario: 'click' });

    await user.click(screen.getByText('Open'));

    await waitFor(() => {
      expect(screen.getByTestId('backdrop').style.pointerEvents).not.toBe('none');
    });
  });
});
