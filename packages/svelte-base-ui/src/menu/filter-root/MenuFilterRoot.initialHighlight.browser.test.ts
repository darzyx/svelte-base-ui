import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import MenuFilterBatchCHost from '../__fixtures__/MenuFilterBatchCHost.svelte';

async function waitSingleFrame() {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

function pressLikeIOSVoiceOver(element: HTMLElement) {
  const init = { pointerType: 'touch', width: 0.333, height: 0.333, pressure: 0 };
  fireEvent.pointerDown(element, init);
  fireEvent.mouseDown(element, { detail: 1 });
  fireEvent.pointerUp(element, init);
  fireEvent.mouseUp(element, { detail: 1 });
  fireEvent.click(element, { detail: 1 });
}

describe('filterable menu initial highlight (browser)', () => {
  beforeEach(async () => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
    await userEvent.hover(document.body, { force: true, position: { x: 0, y: 0 } });
  });

  afterEach(() => {
    cleanup();
  });

  it('focuses the input when a screen reader press opens the menu', async () => {
    render(MenuFilterBatchCHost, { scenario: 'initial-highlight' });
    const trigger = screen.getByRole('button', { name: 'Actions' });
    trigger.focus();
    await tick();

    pressLikeIOSVoiceOver(trigger);

    const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
    await waitFor(() => expect(input).toHaveFocus());
  });

  it('focuses a submenu input when a screen reader press opens the submenu', async () => {
    render(MenuFilterBatchCHost, { scenario: 'initial-highlight-submenu-sr' });

    pressLikeIOSVoiceOver(screen.getByRole('menuitem', { name: 'Move to' }));

    const input = await screen.findByRole('searchbox', { name: 'Filter destinations' });
    await waitFor(() => expect(input).toHaveFocus());
  });

  it('does not focus the input when an item is tapped after a touch open', async () => {
    const onInputFocus = vi.fn();
    render(MenuFilterBatchCHost, { scenario: 'initial-highlight', onInputFocus });
    const trigger = screen.getByRole('button', { name: 'Actions' });
    const touch = { pointerType: 'touch', width: 20, height: 20, pressure: 0.5 };
    fireEvent.pointerDown(trigger, touch);
    fireEvent.mouseDown(trigger, { detail: 1 });
    fireEvent.pointerUp(trigger, touch);
    fireEvent.mouseUp(trigger, { detail: 1 });
    fireEvent.click(trigger, { detail: 1 });

    const item = await screen.findByRole('menuitem', { name: 'Rename' });
    await waitSingleFrame();

    fireEvent.pointerDown(item, touch);
    fireEvent.pointerUp(item, touch);
    fireEvent.mouseOver(item);
    fireEvent.mouseMove(item);
    await waitSingleFrame();

    expect(screen.getByRole('searchbox', { name: 'Filter actions' })).not.toHaveFocus();
    expect(onInputFocus).not.toHaveBeenCalled();
  });
});
