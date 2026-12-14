import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { ContextMenu } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import MenuRegressionHost from '../menu/__fixtures__/MenuRegressionHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<ContextMenu />', () => {
  describeConformance(ContextMenu.Trigger, () => ({
    refInstanceof: HTMLDivElement,
    wrapper: ContextMenu.Root,
  }));

  it('does not turn a standalone Menu.Root inside ContextMenu.Trigger into a submenu', async () => {
    const onSelect = vi.fn();
    render(MenuRegressionHost, { mode: 'menu-inside-context', onSelect });

    const rowTrigger = screen.getByTestId('row-menu-trigger');
    await fireEvent.click(rowTrigger);

    const rowPopup = screen.getByTestId('row-menu-popup');
    expect(rowPopup).toBeTruthy();
    expect(rowPopup.hasAttribute('data-nested')).toBe(false);

    await fireEvent.click(screen.getByTestId('row-menu-item'));
    expect(onSelect).toHaveBeenCalledWith('row');
    expect(screen.queryByTestId('row-menu-popup')).toBeNull();
  });

  it('dismisses open ContextMenu on outside/trigger left pointerdown', async () => {
    render(MenuRegressionHost, { mode: 'menu-inside-context' });

    const ctxTrigger = screen.getByTestId('ctx-trigger');
    await fireEvent.contextMenu(ctxTrigger, { clientX: 50, clientY: 50 });
    expect(screen.getByTestId('ctx-popup')).toBeTruthy();

    await fireEvent.pointerDown(ctxTrigger, { button: 0 });
    expect(screen.queryByTestId('ctx-popup')).toBeNull();
  });

  it('fires ContextMenu item onclick and CheckboxItem toggle exactly once on left click even after >500ms', async () => {
    vi.useFakeTimers();
    try {
      const onSelect = vi.fn();
      render(MenuRegressionHost, { mode: 'context-checkbox', onSelect });

      const ctxTrigger = screen.getByTestId('ctx-trigger');
      await fireEvent.contextMenu(ctxTrigger, { clientX: 50, clientY: 50 });
      await fireEvent.mouseUp(ctxTrigger, { button: 2, clientX: 50, clientY: 50 });

      // Wait longer than LONG_PRESS_DELAY (500ms)
      vi.advanceTimersByTime(600);

      // Normal left-click sequence on CheckboxItem toggles once (stays checked)
      const checkItem = screen.getByTestId('ctx-check');
      await fireEvent.mouseDown(checkItem, { button: 0 });
      await fireEvent.mouseUp(checkItem, { button: 0 });
      await fireEvent.click(checkItem, { button: 0 });
      expect(checkItem.getAttribute('aria-checked')).toBe('true');
      expect(onSelect).toHaveBeenCalledTimes(1);

      // Normal left-click sequence on regular Item fires onclick exactly once
      onSelect.mockClear();
      const deleteItem = screen.getByTestId('ctx-delete');
      await fireEvent.mouseDown(deleteItem, { button: 0 });
      await fireEvent.mouseUp(deleteItem, { button: 0 });
      await fireEvent.click(deleteItem, { button: 0 });
      expect(onSelect).toHaveBeenCalledTimes(1);
      expect(onSelect).toHaveBeenCalledWith('delete');
    } finally {
      vi.useRealTimers();
    }
  });
});
