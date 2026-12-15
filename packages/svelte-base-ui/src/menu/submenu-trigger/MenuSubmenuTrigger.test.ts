import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { clearLoggedMessages } from '../../utils/log.js';
import { Menu } from '../index.js';
import type { MenuStore } from '../store/MenuStore.svelte.js';
import { describeConformance } from '../../test/describeConformance.js';
import MenuConformanceWrapper from '../__fixtures__/MenuConformanceWrapper.svelte';
import MenuSubmenuTriggerHost from '../__fixtures__/MenuSubmenuTriggerHost.svelte';

describe('<Menu.SubmenuTrigger />', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
    clearLoggedMessages();
  });

  afterEach(() => {
    cleanup();
  });

  describeConformance(Menu.SubmenuTrigger, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: MenuConformanceWrapper,
    wrapperProps: { mode: 'submenu' },
    isButtonLike: true,
  }));

  it('keeps a submenu open on direct trigger focus but closes it on guard return', async () => {
    const user = userEvent.setup();
    render(MenuSubmenuTriggerHost, { props: { scenario: 'basic' } });

    await user.keyboard('{Tab}{Enter}');
    const trigger = screen.getByRole('menuitem', { name: 'More' });
    await waitFor(() => {
      expect(trigger).toHaveFocus();
    });

    await user.keyboard('{ArrowRight}');
    const item = await screen.findByRole('menuitem', { name: 'Alpha' });
    await waitFor(() => {
      expect(item).toHaveFocus();
    });

    trigger.focus();
    await tick();
    expect(screen.getByTestId('submenu')).not.toBeNull();

    item.focus();
    await tick();

    const submenu = screen.getByTestId('submenu');
    const guard = submenu.parentElement?.querySelector<HTMLElement>(
      '[data-base-ui-focus-guard][data-type="inside"]',
    );
    expect(guard).toBeTruthy();

    guard?.focus();
    await waitFor(() => {
      expect(trigger).toHaveFocus();
    });
    await waitFor(() => {
      expect(screen.queryByTestId('submenu')).toBeNull();
    });
    expect(screen.getByTestId('parent-menu')).not.toBeNull();

    await user.keyboard('{ArrowDown}');
    await waitFor(() => {
      expect(screen.getByRole('menuitem', { name: 'Play Next' })).toHaveFocus();
    });
  });

  it('follows a submenu trigger id change', async () => {
    let store: MenuStore<any> | null = null;
    const { rerender } = render(MenuSubmenuTriggerHost, {
      props: {
        scenario: 'id-change',
        id: 'first',
        onStore: (s: MenuStore<any>) => {
          store = s;
        },
      },
    });

    const submenuTrigger = screen.getByText('More');
    expect(store!.context.triggerElements.getById('first')).toBe(submenuTrigger);

    await rerender({
      scenario: 'id-change',
      id: 'second',
      onStore: (s: MenuStore<any>) => {
        store = s;
      },
    });

    expect(store!.context.triggerElements.getById('first')).toBeUndefined();
    expect(store!.context.triggerElements.getById('second')).toBe(submenuTrigger);
    expect(store!.context.triggerElements.size).toBe(1);
  });

  it('throws when rendered outside Menu.SubmenuRoot', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(() =>
        render(MenuSubmenuTriggerHost, { props: { scenario: 'orphan-trigger' } }),
      ).toThrow('Base UI: <Menu.SubmenuTrigger> must be placed in <Menu.SubmenuRoot>.');
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('throws when Menu.SubmenuRoot is rendered outside a menu', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(() => render(MenuSubmenuTriggerHost, { props: { scenario: 'orphan-root' } })).toThrow(
        'Base UI: MenuRootContext is missing.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it.each([
    { direction: 'ltr', openKey: 'ArrowRight' },
    { direction: 'rtl', openKey: 'ArrowLeft' },
  ] as const)(
    'opens the submenu with $openKey and highlights a single item in $direction direction',
    async ({ direction, openKey }) => {
      render(MenuSubmenuTriggerHost, { props: { scenario: 'direction', direction } });
      const submenuTrigger = screen.getByText('2');

      fireEvent.focus(submenuTrigger);
      fireEvent.keyDown(submenuTrigger, { key: openKey });

      const submenuItems = await screen.findAllByRole('menuitem');
      const submenuItem1 = submenuItems.find((item) => item.textContent === '2.1');

      await waitFor(() => {
        expect(submenuItem1).toHaveFocus();
      });

      const highlightedItems = screen
        .getAllByRole('menuitem')
        .filter((item) => item.hasAttribute('data-highlighted'));
      expect(highlightedItems).toEqual([submenuItem1]);
    },
  );

  it('sets tabIndex to 0 on the submenu trigger after opening the submenu with a keydown event', async () => {
    render(MenuSubmenuTriggerHost, { props: { scenario: 'direction', direction: 'ltr' } });
    const submenuTrigger = screen.getByText('2');

    fireEvent.focus(submenuTrigger);
    fireEvent.keyDown(submenuTrigger, { key: 'ArrowRight' });

    await waitFor(() => {
      expect(submenuTrigger).toHaveAttribute('tabindex', '0');
    });
  });

  it('uses the label prop for text navigation', async () => {
    const user = userEvent.setup();
    render(MenuSubmenuTriggerHost, { props: { scenario: 'label-typeahead' } });

    screen.getByText('Alpha').focus();
    await tick();
    await user.keyboard('r');

    await waitFor(() => {
      expect(screen.getByTestId('submenu-trigger')).toHaveFocus();
    });
  });

  describe('prop: disabled', () => {
    it('should render with disabled attributes when disabled prop is set', () => {
      render(MenuSubmenuTriggerHost, { props: { scenario: 'disabled' } });
      const submenuTrigger = screen.getByRole('menuitem', { name: 'Open submenu' });
      expect(submenuTrigger).toHaveAttribute('data-disabled');
      expect(submenuTrigger).toHaveAttribute('aria-disabled', 'true');
    });

    it('does not open on hover when disabled', async () => {
      const user = userEvent.setup();
      render(MenuSubmenuTriggerHost, { props: { scenario: 'disabled', delay: 0 } });
      const submenuTrigger = screen.getByRole('menuitem', { name: 'Open submenu' });
      await user.hover(submenuTrigger);
      expect(screen.queryByTestId('submenu-popup')).toBeNull();
    });

    it('should warn when a disabled element is detected via render snippet', async () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      try {
        render(MenuSubmenuTriggerHost, { props: { scenario: 'disabled-rendered-element' } });
        await tick();

        expect(warnSpy).toHaveBeenCalledTimes(1);
        expect(warnSpy).toHaveBeenCalledWith(
          expect.stringContaining(
            'Base UI: A disabled element was detected on <Menu.SubmenuTrigger>. To properly disable the trigger, use the `disabled` prop on the component instead of setting it on the rendered element.',
          ),
        );
      } finally {
        warnSpy.mockRestore();
      }
    });

    it('does not inspect rendered disabled elements in production', async () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const originalNodeEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      try {
        render(MenuSubmenuTriggerHost, { props: { scenario: 'disabled-rendered-element' } });
        await tick();
        expect(warnSpy).not.toHaveBeenCalled();
      } finally {
        process.env.NODE_ENV = originalNodeEnv;
        warnSpy.mockRestore();
      }
    });
  });
});
