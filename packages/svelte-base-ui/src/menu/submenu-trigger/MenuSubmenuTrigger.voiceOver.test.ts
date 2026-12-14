import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import MenuSubmenuTriggerHost from '../__fixtures__/MenuSubmenuTriggerHost.svelte';

vi.mock('../../utils/platform/index.js', async () => {
  const actual = await vi.importActual<typeof import('../../utils/platform/index.js')>(
    '../../utils/platform/index.js',
  );
  return {
    platform: {
      ...actual.platform,
      screenReader: { ...actual.platform.screenReader, voiceOver: true },
    },
  };
});

describe('<Menu.SubmenuTrigger /> with VoiceOver', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    cleanup();
  });

  it('omits the expanded state when the submenu is opened with ArrowRight', async () => {
    const user = userEvent.setup();
    render(MenuSubmenuTriggerHost, { props: { scenario: 'basic' } });

    await user.keyboard('{Tab}{Enter}');

    const submenuTrigger = await screen.findByRole('menuitem', { name: 'More' });
    await waitFor(() => {
      expect(submenuTrigger).toHaveFocus();
    });
    expect(submenuTrigger).toHaveAttribute('aria-expanded', 'false');

    await user.keyboard('{ArrowRight}');

    await screen.findByTestId('submenu');
    await waitFor(() => {
      expect(screen.getByRole('menuitem', { name: 'Alpha' })).toHaveFocus();
    });

    expect(submenuTrigger).not.toHaveAttribute('aria-expanded');
    expect(submenuTrigger).toHaveAttribute('aria-haspopup', 'menu');
  });

  it('omits the expanded state when the submenu is opened with Enter', async () => {
    const user = userEvent.setup();
    render(MenuSubmenuTriggerHost, { props: { scenario: 'basic' } });

    await user.keyboard('{Tab}{Enter}');

    const submenuTrigger = await screen.findByRole('menuitem', { name: 'More' });
    await waitFor(() => {
      expect(submenuTrigger).toHaveFocus();
    });

    await user.keyboard('{Enter}');

    await screen.findByTestId('submenu');
    await waitFor(() => {
      expect(screen.getByRole('menuitem', { name: 'Alpha' })).toHaveFocus();
    });

    expect(submenuTrigger).not.toHaveAttribute('aria-expanded');
  });

  it('keeps the expanded state when the submenu is opened with a pointer', async () => {
    const user = userEvent.setup();
    render(MenuSubmenuTriggerHost, { props: { scenario: 'basic' } });

    await user.click(screen.getByRole('button', { name: 'Actions' }));

    const submenuTrigger = await screen.findByRole('menuitem', { name: 'More' });
    await user.click(submenuTrigger);

    await screen.findByTestId('submenu');

    expect(submenuTrigger).toHaveAttribute('aria-expanded', 'true');
  });
});
