import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { Menu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import MenuConformanceWrapper from '../__fixtures__/MenuConformanceWrapper.svelte';
import MenuPopupHost from '../__fixtures__/MenuPopupHost.svelte';

describe('<Menu.Popup />', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    cleanup();
  });

  describeConformance(Menu.Popup, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: MenuConformanceWrapper,
    wrapperProps: { mode: 'positioner' },
    skipHydration: true,
  }));

  it('defaults aria-labelledby to the trigger id', () => {
    render(MenuPopupHost, { props: { scenario: 'aria-label-prop' } });
    const trigger = screen.getByRole('button', { name: 'Open' });
    const popup = screen.getByRole('menu');
    expect(popup).toHaveAttribute('aria-labelledby', trigger.id);
  });

  it('omits aria-labelledby when aria-label is provided', () => {
    render(MenuPopupHost, {
      props: { scenario: 'aria-label-prop', ariaLabel: 'Custom Menu' },
    });
    const popup = screen.getByRole('menu');
    expect(popup).toHaveAttribute('aria-label', 'Custom Menu');
    expect(popup).not.toHaveAttribute('aria-labelledby');
  });

  it('preserves a custom aria-labelledby prop', () => {
    render(MenuPopupHost, {
      props: { scenario: 'aria-label-prop', ariaLabelledBy: 'custom-label-id' },
    });
    const popup = screen.getByRole('menu');
    expect(popup).toHaveAttribute('aria-labelledby', 'custom-label-id');
  });

  it('preserves aria-labelledby placed on the rendered element via render snippet', () => {
    render(MenuPopupHost, { props: { scenario: 'aria-label-render' } });
    const popup = screen.getByRole('menu');
    expect(popup).toHaveAttribute('aria-labelledby', 'custom-heading');
  });

  it('wires trigger aria-controls to a custom popup id', () => {
    render(MenuPopupHost, { props: { scenario: 'custom-id' } });
    const trigger = screen.getByRole('button', { name: 'Open' });
    const popup = screen.getByRole('menu');
    expect(popup.id).toBe('custom-menu-id');
    expect(trigger).toHaveAttribute('aria-controls', 'custom-menu-id');
  });

  it('stops propagation of composite keys inside a Toolbar even when closed', () => {
    const onParentKeyDown = vi.fn();
    render(MenuPopupHost, { props: { scenario: 'toolbar-composite', onParentKeyDown } });

    const popup = screen.getByTestId('popup');
    for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End']) {
      fireEvent(popup, new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key }));
    }
    expect(onParentKeyDown).not.toHaveBeenCalled();

    fireEvent(popup, new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'F1' }));
    expect(onParentKeyDown).toHaveBeenCalled();
    expect(onParentKeyDown.mock.calls.every(([event]) => event.key === 'F1')).toBe(true);
  });

  it('enters the items at the list boundary when an arrow key leaves custom popup content', async () => {
    const user = userEvent.setup();
    render(MenuPopupHost, { props: { scenario: 'custom-button-content' } });

    await user.click(screen.getByRole('button', { name: 'Open' }));
    const one = await screen.findByRole('menuitem', { name: 'One' });
    one.focus();
    await tick();

    await user.keyboard('{ArrowDown}');
    await waitFor(() => {
      expect(screen.getByRole('menuitem', { name: 'Two' })).toHaveFocus();
    });

    screen.getByRole('button', { name: 'Custom' }).focus();
    await tick();
    await user.keyboard('{ArrowDown}');

    await waitFor(() => {
      expect(one).toHaveFocus();
    });
  });

  it('moves focus into the items when the boundary item is already highlighted', async () => {
    const user = userEvent.setup();
    render(MenuPopupHost, { props: { scenario: 'custom-link-content' } });

    screen.getByRole('button', { name: 'Open' }).focus();
    await tick();
    await user.keyboard('{Enter}');

    const one = await screen.findByRole('menuitem', { name: 'One' });
    await waitFor(() => expect(one).toHaveAttribute('data-highlighted'));

    screen.getByRole('link', { name: 'Profile' }).focus();
    await tick();
    expect(one).toHaveAttribute('data-highlighted');

    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(one).toHaveFocus());

    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Two' })).toHaveFocus());
  });

  it('moves focus into the items when the last item is already highlighted', async () => {
    const user = userEvent.setup();
    render(MenuPopupHost, { props: { scenario: 'custom-link-content' } });

    screen.getByRole('button', { name: 'Open' }).focus();
    await tick();
    await user.keyboard('{ArrowUp}');

    const three = await screen.findByRole('menuitem', { name: 'Three' });
    await waitFor(() => expect(three).toHaveAttribute('data-highlighted'));

    screen.getByRole('link', { name: 'Profile' }).focus();
    await tick();
    expect(three).toHaveAttribute('data-highlighted');

    await user.keyboard('{ArrowUp}');
    await waitFor(() => expect(three).toHaveFocus());

    await user.keyboard('{ArrowUp}');
    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Two' })).toHaveFocus());
  });

  describe('prop: finalFocus', () => {
    it('receives the interaction type of the item press that closed the menu', async () => {
      const user = userEvent.setup();
      const finalFocus = vi.fn(() => true);

      render(MenuPopupHost, { props: { scenario: 'final-focus', finalFocus } });

      const trigger = screen.getByText('Open');

      await user.click(trigger);
      const item = await screen.findByText('Close');
      fireEvent.pointerDown(item, { pointerType: 'mouse' });
      fireEvent.click(item, { detail: 1 });
      await waitFor(() => {
        expect(trigger).toHaveFocus();
      });
      expect(finalFocus).toHaveBeenLastCalledWith('mouse');

      await user.keyboard('{Enter}');
      await screen.findByText('Close');
      await user.keyboard('{Enter}');
      await waitFor(() => {
        expect(trigger).toHaveFocus();
      });
      expect(finalFocus).toHaveBeenLastCalledWith('keyboard');
    });

    it('receives the mouse interaction type after a drag-release item selection', async () => {
      vi.useFakeTimers();
      try {
        const finalFocus = vi.fn(() => true);
        render(MenuPopupHost, { props: { scenario: 'final-focus', finalFocus } });

        const trigger = screen.getByText('Open');
        await fireEvent.mouseDown(trigger, { button: 0 });
        vi.advanceTimersByTime(20);
        await tick();
        const item = screen.getByText('Close');

        vi.advanceTimersByTime(250);
        await tick();
        await fireEvent.mouseUp(item, { button: 0 });
        await tick();

        expect(screen.queryByText('Close')).toBeNull();
        expect(finalFocus).toHaveBeenLastCalledWith('mouse');
      } finally {
        vi.useRealTimers();
      }
    });
  });
});
