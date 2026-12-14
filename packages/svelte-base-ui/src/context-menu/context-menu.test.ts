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
});
