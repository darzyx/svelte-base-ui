import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MenuFilterBatchCHost from '../__fixtures__/MenuFilterBatchCHost.svelte';

async function waitSingleFrame() {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

describe('filterable menu initial highlight', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  it('highlights the first enabled action and keeps the input in the arrow loop', async () => {
    const user = userEvent.setup();
    render(MenuFilterBatchCHost, { scenario: 'initial-highlight' });

    const trigger = screen.getByRole('button', { name: 'Actions' });
    trigger.focus();
    await tick();
    await user.keyboard('{Enter}');

    const input = screen.getByRole('searchbox', { name: 'Filter actions' });
    const rename = screen.getByRole('menuitem', { name: 'Rename' });
    const deleteItem = screen.getByRole('menuitem', { name: 'Delete' });
    await waitFor(() => expect(input).toHaveFocus());
    expect(input).toHaveAttribute('aria-activedescendant', rename.id);

    await user.keyboard('{ArrowDown}');
    expect(input).toHaveAttribute('aria-activedescendant', deleteItem.id);
    await user.keyboard('{ArrowDown}');
    expect(input).not.toHaveAttribute('aria-activedescendant');
    expect(input).toHaveAttribute('data-highlighted');

    await user.keyboard('{ArrowUp}');
    expect(input).toHaveAttribute('aria-activedescendant', deleteItem.id);
    await user.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}');
    expect(input).not.toHaveAttribute('aria-activedescendant');
    expect(input).toHaveFocus();
  });

  it('clears the initial highlight when typing and permits an empty result', async () => {
    const user = userEvent.setup();
    render(MenuFilterBatchCHost, { scenario: 'initial-highlight' });
    screen.getByRole('button', { name: 'Actions' }).focus();
    await tick();
    await user.keyboard('{Enter}');
    const input = screen.getByRole('searchbox', { name: 'Filter actions' });
    await waitFor(() => expect(input).toHaveFocus());

    await user.keyboard('Del');
    expect(input).toHaveValue('Del');
    expect(input).not.toHaveAttribute('aria-activedescendant');
    expect(screen.queryByRole('menuitem', { name: 'Rename' })).toBe(null);

    await user.keyboard('{ArrowDown}');
    expect(input).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('menuitem', { name: 'Delete' }).id,
    );

    await user.keyboard('x');
    expect(input).toHaveValue('Delx');
    expect(input).not.toHaveAttribute('aria-activedescendant');
    expect(await screen.findByText('No actions found.')).toBeVisible();
    expect(input).toHaveFocus();
  });

  it.each(['mouse', 'touch', 'pen'])('handles opening with %s', async (pointerType) => {
    const onInputFocus = vi.fn();
    render(MenuFilterBatchCHost, { scenario: 'initial-highlight', onInputFocus });
    const trigger = screen.getByRole('button', { name: 'Actions' });
    trigger.focus();
    await tick();

    fireEvent.pointerDown(trigger, { pointerType });
    fireEvent.mouseDown(trigger, { detail: 1 });
    fireEvent.pointerUp(trigger, { pointerType });
    fireEvent.mouseUp(trigger, { detail: 1 });
    fireEvent.click(trigger, { detail: 1 });

    const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
    await waitSingleFrame();
    const shouldFocus = pointerType === 'mouse';
    await waitFor(() => expect(input.matches(':focus')).toBe(shouldFocus));
    expect(onInputFocus.mock.calls.length > 0).toBe(shouldFocus);
    expect(input).not.toHaveAttribute('aria-activedescendant');
  });

  it('does not focus the input when opened on hover', async () => {
    const user = userEvent.setup();
    const onInputFocus = vi.fn();
    render(MenuFilterBatchCHost, {
      scenario: 'initial-highlight',
      openOnHover: true,
      onInputFocus,
    });

    await user.hover(screen.getByRole('button', { name: 'Actions' }));

    const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
    await waitSingleFrame();
    expect(input).not.toHaveFocus();
    expect(onInputFocus).not.toHaveBeenCalled();
  });

  it('highlights the first action again when reopening', async () => {
    const user = userEvent.setup();
    render(MenuFilterBatchCHost, { scenario: 'initial-highlight' });
    const trigger = screen.getByRole('button', { name: 'Actions' });
    trigger.focus();
    await tick();
    await user.keyboard('{Enter}');
    const input = screen.getByRole('searchbox', { name: 'Filter actions' });
    await waitFor(() => expect(input).toHaveFocus());
    await user.keyboard('{ArrowDown}{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());
    await user.keyboard('{Enter}');

    const reopenedInput = screen.getByRole('searchbox', { name: 'Filter actions' });
    await waitFor(() => expect(reopenedInput).toHaveFocus());
    expect(reopenedInput).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('menuitem', { name: 'Rename' }).id,
    );
  });

  it('does not highlight an item when a controlled open follows a keyboard open', async () => {
    const user = userEvent.setup();
    const { rerender } = render(MenuFilterBatchCHost, {
      scenario: 'initial-highlight-controlled',
      controlledOpen: undefined,
    });
    screen.getByRole('button', { name: 'Actions' }).focus();
    await tick();
    await user.keyboard('{ArrowDown}');
    const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
    await waitFor(() => {
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('menuitem', { name: 'Rename' }).id,
      );
    });

    await rerender({ scenario: 'initial-highlight-controlled', controlledOpen: false });
    await waitFor(() => {
      expect(screen.queryByRole('searchbox', { name: 'Filter actions' })).toBe(null);
    });
    await rerender({ scenario: 'initial-highlight-controlled', controlledOpen: true });

    const reopenedInput = await screen.findByRole('searchbox', { name: 'Filter actions' });
    await waitSingleFrame();
    expect(reopenedInput).not.toHaveAttribute('aria-activedescendant');
  });
});
