import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { Popover } from '../index.js';
import { REASONS } from '../../internals/reasons.js';
import { describeConformance } from '../../test/describeConformance.js';
import PopoverPartWrapper from '../__fixtures__/PopoverPartWrapper.svelte';
import PopoverCloseHost from './__fixtures__/PopoverCloseHost.svelte';

function isElementOrAncestorInert(element: HTMLElement) {
  let current: HTMLElement | null = element;
  while (current) {
    if (current.getAttribute('aria-hidden') === 'true' || current.hasAttribute('inert')) {
      return true;
    }
    current = current.parentElement;
  }
  return false;
}

describe('<Popover.Close />', () => {
  describeConformance(Popover.Close, () => ({
    refInstanceof: window.HTMLButtonElement,
    wrapper: PopoverPartWrapper,
    wrapperProps: { level: 'popup' },
    renderTag: 'button',
    isButtonLike: true,
    skipHydration: true,
  }));

  it('renders when popover is closed', async () => {
    render(PopoverCloseHost, { scenario: 'closed' });

    expect(screen.queryByRole('button', { name: 'Close popover' })).not.toBe(null);
  });

  it('should close popover when clicked', async () => {
    render(PopoverCloseHost, { scenario: 'basic' });

    expect(screen.queryByText('Content')).not.toBe(null);

    await fireEvent.click(screen.getByTestId('close'));

    expect(screen.queryByText('Content')).toBe(null);
  });

  it('keeps the trigger when closing with a tooltip trigger close button', async () => {
    const handleOpenChange = vi.fn();

    render(PopoverCloseHost, {
      scenario: 'tooltip-close',
      onOpenChange: handleOpenChange,
    });

    expect(screen.queryByText('Content')).not.toBe(null);

    await fireEvent.click(screen.getByTestId('close'));

    expect(screen.queryByText('Content')).toBe(null);
    expect(handleOpenChange.mock.calls[0][0]).toBe(false);
    expect(handleOpenChange.mock.calls[0][1].reason).toBe(REASONS.closePress);
    expect(handleOpenChange.mock.calls[0][1].trigger?.id).toBe('trigger-1');
  });

  // `triggerId` can point at a trigger that isn't mounted (for example while a controlled id is
  // being handed over), but the popup is still anchored to the element it opened against, so the
  // close event has to report that element rather than nothing.
  it('falls back to the active trigger element when the active trigger id is unregistered', async () => {
    const handleOpenChange = vi.fn();

    const { rerender } = render(PopoverCloseHost, {
      scenario: 'repoint-trigger-id',
      triggerId: 'trigger-1',
      onOpenChange: handleOpenChange,
    });

    await rerender({
      scenario: 'repoint-trigger-id',
      triggerId: 'unregistered',
      onOpenChange: handleOpenChange,
    });

    await fireEvent.click(screen.getByTestId('close'));

    expect(handleOpenChange).toHaveBeenCalledTimes(1);
    expect(handleOpenChange.mock.calls[0][1].reason).toBe(REASONS.closePress);
    expect(handleOpenChange.mock.calls[0][1].trigger).toBe(
      screen.getByRole('button', {
        name: 'Trigger',
      }),
    );
  });

  it('reports no trigger when the active trigger id has no mounted trigger', async () => {
    const handleOpenChange = vi.fn();

    render(PopoverCloseHost, {
      scenario: 'never-mounted-trigger',
      onOpenChange: handleOpenChange,
    });

    await fireEvent.click(screen.getByTestId('close'));

    expect(screen.queryByText('Content')).toBe(null);
    expect(handleOpenChange).toHaveBeenCalledTimes(1);
    expect(handleOpenChange.mock.calls[0][1].reason).toBe(REASONS.closePress);
    expect(handleOpenChange.mock.calls[0][1].trigger).toBe(undefined);
  });

  it.each([true, 'trap-focus'] as const)(
    'enables modal focus management when `modal=%s` and close is rendered',
    async (modal) => {
      render(PopoverCloseHost, { scenario: 'modal-with-close', modal });

      await waitFor(() => {
        expect(isElementOrAncestorInert(screen.getByTestId('outside'))).toBe(true);
      });
    },
  );

  it('does not enable modal focus management when close is not rendered', async () => {
    render(PopoverCloseHost, { scenario: 'modal-without-close' });

    expect(screen.getByText('Content')).toBeVisible();
    expect(isElementOrAncestorInert(screen.getByTestId('outside'))).toBe(false);
  });
});
