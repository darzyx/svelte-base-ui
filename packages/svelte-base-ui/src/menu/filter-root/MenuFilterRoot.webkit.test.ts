import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../utils/platform/index.js', async () => {
  const actual = await vi.importActual<typeof import('../../utils/platform/index.js')>(
    '../../utils/platform/index.js',
  );
  return {
    platform: {
      ...actual.platform,
      engine: { ...actual.platform.engine, webkit: true },
    },
  };
});

import MenuFilterBatchAHost from '../__fixtures__/MenuFilterBatchAHost.svelte';

describe('<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> (WebKit)', () => {
  it('marks only the highlighted item while its input is focused in WebKit', async () => {
    const user = userEvent.setup();
    render(MenuFilterBatchAHost, { scenario: 'webkit-basic' });

    const input = screen.getByRole('searchbox', { name: 'Filter actions' });
    await waitFor(() => {
      expect(input).toHaveFocus();
    });

    const apple = screen.getByRole('menuitem', { name: 'Apple' });
    const banana = screen.getByRole('menuitem', { name: 'Banana' });
    expect(apple).not.toHaveAttribute('aria-selected');

    await user.keyboard('{ArrowDown}');

    expect(apple).toHaveAttribute('aria-selected', 'true');
    expect(banana).not.toHaveAttribute('aria-selected');
    expect(input).toHaveAttribute('aria-activedescendant', apple.id);

    await user.keyboard('{ArrowDown}');

    expect(apple).not.toHaveAttribute('aria-selected');
    expect(banana).toHaveAttribute('aria-selected', 'true');

    input.blur();
    await tick();
    expect(banana).not.toHaveAttribute('aria-selected');

    input.focus();
    await tick();
    expect(banana).toHaveAttribute('aria-selected', 'true');
  });

  it('keeps selection state when a focused input is replaced', async () => {
    const user = userEvent.setup();
    const { rerender } = render(MenuFilterBatchAHost, {
      scenario: 'webkit-basic',
      autoFocus: true,
      inputKey: 'first',
    });
    await waitFor(() =>
      expect(screen.getByRole('searchbox', { name: 'Filter actions' })).toHaveFocus(),
    );

    await rerender({ scenario: 'webkit-basic', autoFocus: true, inputKey: 'second' });
    const replacement = screen.getByRole('searchbox', { name: 'Filter actions' });
    await waitFor(() => expect(replacement).toHaveFocus());

    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Apple' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('keeps selection in sync when a focused input is replaced without autofocus', async () => {
    const user = userEvent.setup();
    const { rerender } = render(MenuFilterBatchAHost, {
      scenario: 'webkit-basic',
      autoFocus: true,
      inputKey: 'first',
    });
    const input = screen.getByRole('searchbox', { name: 'Filter actions' });
    await waitFor(() => expect(input).toHaveFocus());
    await user.keyboard('{ArrowDown}');
    const apple = screen.getByRole('menuitem', { name: 'Apple' });
    expect(apple).toHaveAttribute('aria-selected', 'true');

    await rerender({ scenario: 'webkit-basic', autoFocus: false, inputKey: 'second' });
    const replacement = screen.getByRole('searchbox', { name: 'Filter actions' });
    expect(replacement).not.toBe(input);
    expect(apple.getAttribute('aria-selected')).toBe(
      replacement.matches(':focus') ? 'true' : null,
    );
  });

  it('clears selection when the focused input unmounts while the menu stays open', async () => {
    const user = userEvent.setup();
    const { rerender } = render(MenuFilterBatchAHost, {
      scenario: 'webkit-basic',
      autoFocus: true,
    });
    const input = screen.getByRole('searchbox', { name: 'Filter actions' });
    await waitFor(() => expect(input).toHaveFocus());
    await user.keyboard('{ArrowDown}');
    const apple = screen.getByRole('menuitem', { name: 'Apple' });
    expect(apple).toHaveAttribute('aria-selected', 'true');

    await rerender({ scenario: 'webkit-basic', autoFocus: true, showInput: false });
    expect(screen.queryByRole('searchbox', { name: 'Filter actions' })).toBe(null);
    expect(apple).toBeInTheDocument();
    expect(apple).not.toHaveAttribute('aria-selected');
  });

  it('does not restore selection after a focused input unmounts and the menu reopens on hover', async () => {
    const user = userEvent.setup();
    const { rerender } = render(MenuFilterBatchAHost, {
      scenario: 'webkit-controlled-hover',
      controlledOpen: true,
    });
    const input = screen.getByRole('searchbox', { name: 'Filter actions' });
    await waitFor(() => expect(input).toHaveFocus());
    expect(screen.getByRole('menuitem', { name: 'Apple' })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    await rerender({ scenario: 'webkit-controlled-hover', controlledOpen: false });
    await waitFor(() =>
      expect(screen.queryByRole('searchbox', { name: 'Filter actions' })).toBe(null),
    );

    await rerender({ scenario: 'webkit-controlled-hover', controlledOpen: undefined });
    await user.hover(screen.getByRole('button', { name: 'Actions' }));
    const reopenedInput = await screen.findByRole('searchbox', { name: 'Filter actions' });
    expect(reopenedInput).not.toHaveFocus();
    expect(screen.getByRole('menuitem', { name: 'Apple' })).not.toHaveAttribute('aria-selected');
  });

  it('preserves checked state on checkbox and radio items in WebKit', async () => {
    const user = userEvent.setup();
    render(MenuFilterBatchAHost, { scenario: 'webkit-checkbox-radio' });

    const checkbox = screen.getByRole('menuitemcheckbox', { name: 'Details' });
    const radio = screen.getByRole('menuitemradio', { name: 'Date' });
    await waitFor(() => {
      expect(screen.getByRole('searchbox', { name: 'Filter actions' })).toHaveFocus();
    });

    await user.keyboard('{ArrowDown}');
    expect(checkbox).toHaveAttribute('aria-selected', 'true');
    expect(checkbox).toHaveAttribute('aria-checked', 'true');

    await user.keyboard('{ArrowDown}');
    expect(radio).toHaveAttribute('aria-selected', 'true');
    expect(radio).toHaveAttribute('aria-checked', 'true');
  });

  it('marks highlighted links and submenu triggers while their input is focused in WebKit', async () => {
    const user = userEvent.setup();
    render(MenuFilterBatchAHost, { scenario: 'webkit-link-submenu' });

    const input = screen.getByRole('searchbox', { name: 'Filter actions' });
    const link = screen.getByRole('menuitem', { name: 'Documentation' });
    const submenuTrigger = screen.getByRole('menuitem', { name: 'More actions' });
    const plainSubmenuTrigger = screen.getByRole('menuitem', { name: 'Plain submenu' });
    await waitFor(() => {
      expect(input).toHaveFocus();
    });

    await user.keyboard('{ArrowDown}');
    expect(link).toHaveAttribute('aria-selected', 'true');
    expect(submenuTrigger).not.toHaveAttribute('aria-selected');
    expect(input).toHaveAttribute('aria-activedescendant', link.id);

    await user.keyboard('{ArrowDown}');
    expect(link).not.toHaveAttribute('aria-selected');
    expect(submenuTrigger).toHaveAttribute('aria-selected', 'true');
    expect(input).toHaveAttribute('aria-activedescendant', submenuTrigger.id);

    expect(plainSubmenuTrigger).not.toHaveAttribute('aria-selected');
    await user.keyboard('{ArrowDown}');

    expect(submenuTrigger).not.toHaveAttribute('aria-selected');
    expect(plainSubmenuTrigger).toHaveAttribute('aria-selected', 'true');
    expect(input).toHaveAttribute('aria-activedescendant', plainSubmenuTrigger.id);
  });

  it('marks items inside an opened submenu while its input is focused', async () => {
    const user = userEvent.setup();
    render(MenuFilterBatchAHost, { scenario: 'webkit-open-submenu' });

    await waitFor(() => {
      expect(screen.getByRole('searchbox', { name: 'Filter actions' })).toHaveFocus();
    });
    await user.keyboard('{ArrowDown}{ArrowRight}');

    const submenuInput = await screen.findByRole('searchbox', { name: 'Filter more actions' });
    await waitFor(() => {
      expect(submenuInput).toHaveFocus();
    });

    const shareItem = screen.getByRole('menuitem', { name: 'Share' });
    const submenuTrigger = screen.getByRole('menuitem', { name: 'More actions' });
    expect(submenuTrigger).not.toHaveAttribute('aria-selected');
    expect(shareItem).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{ArrowUp}');
    expect(shareItem).not.toHaveAttribute('aria-selected');

    await user.keyboard('{ArrowDown}');
    expect(shareItem).toHaveAttribute('aria-selected', 'true');
    expect(submenuInput).toHaveAttribute('aria-activedescendant', shareItem.id);
  });

  it('leaves plain menu items alone, which navigate with real focus', () => {
    render(MenuFilterBatchAHost, { scenario: 'webkit-plain' });
    expect(screen.getByRole('menuitem', { name: 'Apple' })).not.toHaveAttribute('aria-selected');
  });
});
