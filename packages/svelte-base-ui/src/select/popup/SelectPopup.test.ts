import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Select } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import SelectConformanceWrapper from '../__fixtures__/SelectConformanceWrapper.svelte';
import SelectPopupHost from '../__fixtures__/SelectPopupHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<Select.Popup />', () => {
  describeConformance(Select.Popup, () => ({
    refInstanceof: HTMLDivElement,
    wrapper: SelectConformanceWrapper,
    wrapperProps: { mode: 'portal-positioner' },
    // Portal renders nothing on SSR
    skipHydration: true,
  }));

  it('throws a descriptive error when rendered outside <Select.Positioner>', () => {
    expect(() => render(SelectPopupHost, { mode: 'outside-positioner' })).toThrow(
      'Base UI: SelectPositionerContext is missing. SelectPositioner parts must be placed within <Select.Positioner>.',
    );
  });

  it('keeps arrow keys inside the popup when the trigger lives in a toolbar', async () => {
    const onToolbarKeyDown = vi.fn();
    const user = userEvent.setup();
    render(SelectPopupHost, { mode: 'toolbar', onToolbarKeyDown });

    const trigger = screen.getByTestId('trigger');
    trigger.focus();

    await user.keyboard('{Enter}');
    await screen.findByRole('listbox');
    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'a' })).toHaveFocus();
    });

    onToolbarKeyDown.mockClear();

    await user.keyboard('{ArrowRight}');

    expect(onToolbarKeyDown).not.toHaveBeenCalled();
    expect(screen.getByTestId('next')).not.toHaveFocus();
  });

  it('moves focus into the items when the boundary item is already highlighted', async () => {
    const user = userEvent.setup();
    render(SelectPopupHost, { mode: 'boundary-item' });

    screen.getByTestId('trigger').focus();
    await user.keyboard('[Enter]');

    const a = await screen.findByRole('option', { name: 'a' });
    await waitFor(() => expect(a).toHaveAttribute('data-highlighted'));
    screen.getByRole('button', { name: 'Select all' }).focus();
    expect(a).toHaveAttribute('data-highlighted');

    await user.keyboard('[ArrowDown]');
    await waitFor(() => expect(a).toHaveFocus());

    await user.keyboard('[ArrowDown]');
    await waitFor(() => expect(screen.getByRole('option', { name: 'b' })).toHaveFocus());
  });

  it('has aria attributes when no Select.List is present', async () => {
    const user = userEvent.setup();
    render(SelectPopupHost, { mode: 'aria-no-list' });

    const trigger = screen.getByRole('combobox');

    expect(trigger).not.toHaveAttribute('aria-controls');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await user.click(trigger);

    const popup = await screen.findByTestId('popup');
    const listbox = await screen.findByRole('listbox');

    expect(popup).toBe(listbox);
    expect(popup.id).not.toBe('');
    expect(popup).toHaveAttribute('aria-multiselectable', 'true');
    expect(trigger).toHaveAttribute('aria-controls', popup.id);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
  });

  it('places aria attributes on Select.List instead if it is present', async () => {
    const user = userEvent.setup();
    render(SelectPopupHost, { mode: 'aria-with-list' });

    const trigger = screen.getByRole('combobox');

    expect(trigger).not.toHaveAttribute('aria-controls');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');

    await user.click(trigger);

    const popup = await screen.findByTestId('popup');
    const list = await screen.findByTestId('list');
    const listbox = await screen.findByRole('listbox');

    expect(list).toBe(listbox);
    expect(list).toHaveAttribute('aria-multiselectable');
    expect(popup).toHaveAttribute('role', 'presentation');
    expect(popup).not.toHaveAttribute('aria-multiselectable');
    expect(list.id).not.toBe('');
    expect(trigger).toHaveAttribute('aria-controls', list.id);
    expect(trigger).not.toHaveAttribute('aria-controls', popup.id);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
  });

  it('restores transform-related inline styles after measurement', async () => {
    let popupElement: HTMLElement | null = null;
    render(SelectPopupHost, {
      mode: 'restore-transforms',
      onPopupRef: (el: HTMLElement | null) => {
        popupElement = el;
      },
    });

    await new Promise<void>(queueMicrotask);

    expect(popupElement).not.toBe(null);
    expect(popupElement!.style.getPropertyValue('transform')).toBe('translateX(10px)');
    expect(popupElement!.style.getPropertyValue('scale')).toBe('0.8');
    expect(popupElement!.style.getPropertyValue('translate')).toBe('1px 2px');
  });

  it('does not resize the positioner when the list scrolls before the popup is placed', async () => {
    render(SelectPopupHost, { mode: 'closed-scroll' });

    const positioner = screen.getByTestId('positioner');
    const geometryBefore = {
      height: positioner.style.height,
      top: positioner.style.top,
      bottom: positioner.style.bottom,
    };

    fireEvent.scroll(screen.getByTestId('list'));

    expect({
      height: positioner.style.height,
      top: positioner.style.top,
      bottom: positioner.style.bottom,
    }).toEqual(geometryBefore);
    expect(screen.getByTestId('up-arrow')).not.toHaveAttribute('data-visible');
  });
});
