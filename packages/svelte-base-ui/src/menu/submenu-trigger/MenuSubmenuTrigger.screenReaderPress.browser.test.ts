import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from 'vitest/browser';
import MenuSubmenuTriggerHost from '../__fixtures__/MenuSubmenuTriggerHost.svelte';

function fireScreenReaderMouseDown(element: Element) {
  fireEvent.pointerDown(element, {
    pointerType: 'mouse',
    width: 1,
    height: 1,
    pressure: 0,
    detail: 0,
    buttons: 0,
  });
  fireEvent.mouseDown(element, { detail: 0 });
}

function fireScreenReaderPress(element: Element) {
  fireScreenReaderMouseDown(element);
  fireEvent.click(element, { detail: 0 });
}

async function waitForFrames(count = 2) {
  for (let i = 0; i < count; i += 1) {
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    });
  }
}

describe('<Menu.SubmenuTrigger /> with a screen reader press (browser)', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    cleanup();
  });

  it('toggles the submenu on repeated screen reader activation with the default `openOnHover`', async () => {
    render(MenuSubmenuTriggerHost, { props: { scenario: 'basic' } });

    await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
    const submenuTrigger = await screen.findByTestId('submenu-trigger');

    fireScreenReaderPress(submenuTrigger);

    await screen.findByTestId('submenu');
    await waitForFrames();

    fireScreenReaderPress(submenuTrigger);

    await waitFor(() => {
      expect(screen.queryByTestId('submenu')).toBeNull();
    });
    expect(screen.getByTestId('parent-menu')).not.toBeNull();
    await waitForFrames();

    fireScreenReaderPress(submenuTrigger);

    expect(await screen.findByTestId('submenu')).not.toBeNull();
    await waitForFrames();
    expect(screen.getByTestId('parent-menu')).not.toBeNull();
  });

  it('does not close the submenu on the trailing click of a screen reader press with `openOnHover=false`', async () => {
    render(MenuSubmenuTriggerHost, { props: { scenario: 'basic', openOnHover: false } });

    await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
    const submenuTrigger = await screen.findByTestId('submenu-trigger');

    fireScreenReaderMouseDown(submenuTrigger);

    await screen.findByTestId('submenu');

    fireEvent.click(submenuTrigger, { detail: 0 });
    await waitForFrames();

    expect(screen.queryByTestId('submenu')).not.toBeNull();
  });

  it('opens on a screen reader press without waiting a frame', async () => {
    render(MenuSubmenuTriggerHost, { props: { scenario: 'basic' } });

    await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
    const submenuTrigger = await screen.findByTestId('submenu-trigger');

    fireScreenReaderMouseDown(submenuTrigger);

    await waitFor(() => {
      expect(screen.queryByTestId('submenu')).not.toBeNull();
    });
  });

  it('reports the trigger, not a pressed descendant, as the opener', async () => {
    const onSubmenuOpenChange = vi.fn();
    render(MenuSubmenuTriggerHost, {
      props: { scenario: 'descendant-press', onSubmenuOpenChange },
    });

    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    const submenuTrigger = await screen.findByTestId('submenu-trigger');

    fireScreenReaderPress(screen.getByTestId('icon'));

    await screen.findByTestId('submenu');
    expect(onSubmenuOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ trigger: submenuTrigger }),
    );
  });

  it('ignores an ordinary mouse press with the default `openOnHover`', async () => {
    render(MenuSubmenuTriggerHost, { props: { scenario: 'basic' } });

    await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
    const submenuTrigger = await screen.findByTestId('submenu-trigger');

    fireEvent.pointerDown(submenuTrigger, {
      pointerType: 'mouse',
      width: 1,
      height: 1,
      pressure: 0,
      detail: 0,
      buttons: 1,
    });
    fireEvent.mouseDown(submenuTrigger);
    fireEvent.click(submenuTrigger, { detail: 1 });

    await waitForFrames();

    expect(screen.queryByTestId('submenu')).toBeNull();
  });

  it('opens a filterable submenu from a filterable parent and focuses its input', async () => {
    render(MenuSubmenuTriggerHost, { props: { scenario: 'filter-submenu-sr' } });

    await waitFor(() => {
      expect(screen.getByRole('searchbox', { name: 'Filter actions' })).toHaveFocus();
    });
    const submenuTrigger = screen.getByTestId('submenu-trigger');

    fireScreenReaderPress(submenuTrigger);

    expect(await screen.findByTestId('submenu')).not.toBeNull();
    await waitFor(() => {
      expect(screen.getByRole('searchbox', { name: 'Filter more' })).toHaveFocus();
    });
  });

  it('keeps focus in a kept-mounted filterable submenu opened by a screen reader press', async () => {
    render(MenuSubmenuTriggerHost, { props: { scenario: 'filter-submenu-sr-keep-mounted' } });

    await waitFor(() => {
      expect(screen.getByRole('searchbox', { name: 'Filter actions' })).toHaveFocus();
    });

    fireScreenReaderPress(screen.getByTestId('submenu-trigger'));

    await waitFor(() => {
      expect(screen.getByRole('searchbox', { name: 'Filter more' })).toHaveFocus();
    });
    await waitForFrames();
    expect(screen.getByRole('searchbox', { name: 'Filter more' })).toHaveFocus();
  });
});
