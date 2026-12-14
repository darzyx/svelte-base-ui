import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import MenuFilterBatchCHost from '../__fixtures__/MenuFilterBatchCHost.svelte';

async function waitSingleFrame() {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

async function waitForParentFocus(filteredParent: boolean) {
  const owner = filteredParent
    ? screen.getByRole('searchbox', { name: 'Filter actions' })
    : screen.getByTestId('parent-list');
  await waitFor(() => expect(owner).toHaveFocus());
}

async function press(trigger: HTMLElement, pointerType: string) {
  fireEvent.pointerDown(trigger, {
    pointerType,
    width: 10,
    height: 10,
    pressure: 0.5,
  });
  fireEvent.mouseDown(trigger, { detail: 1 });
  await waitSingleFrame();
  fireEvent.pointerUp(trigger, { pointerType });
  fireEvent.mouseUp(trigger, { detail: 1 });
  fireEvent.click(trigger, { detail: 1 });
}

describe.each([false, true])('submenu pointer focus with filteredParent=%s', (filteredParent) => {
  it.each(['mouse', 'touch', 'pen'])(
    'handles a %s press without hover opening',
    async (pointerType) => {
      render(MenuFilterBatchCHost, {
        scenario: 'pointer-focus',
        filteredParent,
        submenuOpenOnHover: false,
      });
      await waitForParentFocus(filteredParent);
      await press(screen.getByRole('menuitem', { name: 'More' }), pointerType);
      const input = await screen.findByRole('searchbox', { name: 'Filter more actions' });
      await waitSingleFrame();
      await waitFor(() => expect(input.matches(':focus')).toBe(pointerType === 'mouse'));
    },
  );

  it('does not focus the input after a touch press with hover opening enabled', async () => {
    render(MenuFilterBatchCHost, { scenario: 'pointer-focus', filteredParent });
    await waitForParentFocus(filteredParent);
    await press(screen.getByRole('menuitem', { name: 'More' }), 'touch');
    const input = await screen.findByRole('searchbox', { name: 'Filter more actions' });
    await waitSingleFrame();
    expect(input).not.toHaveFocus();
  });

  it.each(['mouse', 'touch', 'pen'])(
    'does not focus a hover-opened input on a %s press',
    async (pointerType) => {
      const user = userEvent.setup();
      render(MenuFilterBatchCHost, { scenario: 'pointer-focus', filteredParent });
      await waitForParentFocus(filteredParent);
      const trigger = screen.getByRole('menuitem', { name: 'More' });
      await user.hover(trigger);
      const input = await screen.findByRole('searchbox', { name: 'Filter more actions' });
      await waitSingleFrame();
      expect(input).not.toHaveFocus();
      await press(trigger, pointerType);
      await waitSingleFrame();
      expect(input).not.toHaveFocus();
    },
  );

  it('lets keyboard activation enter a hover-opened submenu', async () => {
    const user = userEvent.setup();
    render(MenuFilterBatchCHost, { scenario: 'pointer-focus', filteredParent });
    await waitForParentFocus(filteredParent);
    const trigger = screen.getByRole('menuitem', { name: 'More' });
    await user.hover(trigger);
    const input = await screen.findByRole('searchbox', { name: 'Filter more actions' });
    await waitSingleFrame();
    expect(input).not.toHaveFocus();
    fireEvent.click(trigger, { detail: 0 });
    await waitFor(() => expect(input).toHaveFocus());
  });
});
