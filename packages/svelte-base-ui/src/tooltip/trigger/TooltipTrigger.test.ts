import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { Tooltip } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import TooltipTriggerHost from './__fixtures__/TooltipTriggerHost.svelte';

describe('<Tooltip.Trigger />', () => {
  describeConformance(Tooltip.Trigger, () => ({
    refInstanceof: window.HTMLButtonElement,
    wrapper: TooltipTriggerHost,
    wrapperProps: { mode: 'wrapper' },
  }));

  it('throws a descriptive error when rendered without a root or a handle', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(TooltipTriggerHost, { mode: 'outside' })).toThrow(
        'Base UI: <Tooltip.Trigger> must be either used within a <Tooltip.Root> component or provided with a handle.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('removes `data-popup-open` as soon as `open` becomes false', async () => {
    render(TooltipTriggerHost, { mode: 'prevent-unmount' });
    const trigger = screen.getByTestId('trigger');

    await fireEvent.mouseEnter(trigger);
    await fireEvent.mouseMove(trigger);
    await tick();
    expect(trigger).toHaveAttribute('data-popup-open');
    expect(screen.getByText('Content')).not.toBe(null);

    await fireEvent.mouseLeave(trigger);
    await tick();
    expect(trigger).not.toHaveAttribute('data-popup-open');
    expect(screen.getByText('Content')).not.toBe(null);
  });

  it('opens when the rendered trigger element has its own id', async () => {
    const user = userEvent.setup();
    render(TooltipTriggerHost, { mode: 'custom-id' });

    const trigger = screen.getByTestId('trigger');

    expect(trigger).toHaveAttribute('id', 'custom-button');

    await user.hover(trigger);

    await waitFor(() => {
      expect(screen.getByTestId('popup')).not.toBe(null);
    });
    expect(trigger).toHaveAttribute('data-popup-open');
  });
});
