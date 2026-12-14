import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { PATIENT_CLICK_THRESHOLD } from '../../utils/popups/popupOpenState.js';
import { Menu, createMenuHandle } from '../index.js';
import type { BaseUIEvent } from '../../types/index.js';
import { describeConformance } from '../../test/describeConformance.js';
import MenuConformanceWrapper from '../__fixtures__/MenuConformanceWrapper.svelte';
import MenuTriggerHost from '../__fixtures__/MenuTriggerHost.svelte';

describe('<Menu.Trigger />', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  describeConformance(Menu.Trigger, () => ({
    refInstanceof: window.HTMLButtonElement,
    wrapper: MenuConformanceWrapper,
    wrapperProps: { mode: 'root' },
    isButtonLike: true,
  }));

  it('throws without Menu.Root or a handle', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(() => render(MenuTriggerHost, { props: { scenario: 'orphan' } })).toThrow(
        'Base UI: <Menu.Trigger> must be either used within a <Menu.Root> component or provided with a handle.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  describe('prop: disabled', () => {
    it('should render a disabled button', () => {
      render(MenuTriggerHost, { props: { scenario: 'trigger-only', disabled: true } });
      const button = screen.getByRole('button');
      expect(button).toHaveProperty('disabled', true);
    });

    it('should not open the menu when clicked', async () => {
      const user = userEvent.setup();
      render(MenuTriggerHost, { props: { scenario: 'basic', disabled: true } });

      const button = screen.getByRole('button');
      await user.click(button);

      expect(screen.queryByRole('menu', { hidden: false })).toBeNull();
    });
  });

  it('removes the hover mouseup listener when unmounted before mouseup', async () => {
    const addEventListenerSpy = vi.spyOn(document, 'addEventListener');
    const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener');

    try {
      const user = userEvent.setup();
      const { unmount } = render(MenuTriggerHost, {
        props: { scenario: 'basic', openOnHover: true, delay: 0 },
      });

      const trigger = screen.getByRole('button', { name: 'Open' });
      addEventListenerSpy.mockClear();
      await user.hover(trigger);
      await screen.findByRole('menu', { hidden: false });

      const mouseUpListener = addEventListenerSpy.mock.calls.find(
        (call) => call[0] === 'mouseup',
      )?.[1];
      expect(mouseUpListener).toBeTypeOf('function');

      unmount();
      expect(removeEventListenerSpy).toHaveBeenCalledWith('mouseup', mouseUpListener);
    } finally {
      addEventListenerSpy.mockRestore();
      removeEventListenerSpy.mockRestore();
    }
  });

  describe('keyboard navigation', () => {
    const cases = [
      { buttonType: 'native', key: 'ArrowUp' },
      { buttonType: 'native', key: 'ArrowDown' },
      { buttonType: 'non-native', key: 'ArrowUp' },
      { buttonType: 'non-native', key: 'ArrowDown' },
      { buttonType: 'non-native', key: 'Enter' },
      { buttonType: 'non-native', key: ' ' },
    ] as const;

    it.each(cases)(
      'opens the menu when pressing $key on a $buttonType button',
      async ({ buttonType, key }) => {
        const user = userEvent.setup();
        render(MenuTriggerHost, {
          props: { scenario: 'basic', nonNative: buttonType === 'non-native' },
        });

        const button = screen.getByRole('button', { name: 'Open' });
        expect(button.tagName).toBe(buttonType === 'native' ? 'BUTTON' : 'SPAN');
        button.focus();
        await tick();

        await user.keyboard(key === ' ' ? ' ' : `{${key}}`);

        expect(screen.getByRole('menu', { hidden: false })).toBeInTheDocument();
      },
    );
  });

  describe('style hooks', () => {
    it('should have the data-popup-open and data-pressed attributes when open', async () => {
      render(MenuTriggerHost, { props: { scenario: 'trigger-only' } });

      const trigger = screen.getByRole('button');
      trigger.click();
      await tick();

      expect(trigger).toHaveAttribute('data-popup-open');
      expect(trigger).toHaveAttribute('data-pressed');
    });

    it('keeps the data-popup-open attribute and handle.isOpen when a controlled close is vetoed', async () => {
      const user = userEvent.setup();
      const handle = createMenuHandle();
      render(MenuTriggerHost, {
        props: { scenario: 'controlled-veto-close', handle, vetoClose: true },
      });

      const trigger = screen.getByRole('button', { name: 'Actions' });
      await user.click(trigger);

      await screen.findByRole('menu');
      expect(trigger).toHaveAttribute('data-popup-open');
      expect(handle.isOpen).toBe(true);

      await user.click(screen.getByRole('button', { name: 'Outside' }));

      expect(screen.getByRole('menu')).toHaveAttribute('data-open');
      expect(trigger).toHaveAttribute('data-popup-open');
      expect(handle.isOpen).toBe(true);
    });
  });

  describe('impatient clicks with `openOnHover=true`', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    it('does not close the menu if the user clicks too quickly', async () => {
      render(MenuTriggerHost, {
        props: { scenario: 'trigger-only', delay: 0, openOnHover: true },
      });

      const trigger = screen.getByRole('button');
      await fireEvent.mouseMove(trigger);
      await vi.advanceTimersByTimeAsync(PATIENT_CLICK_THRESHOLD - 1);
      await fireEvent.click(trigger);

      expect(trigger).toHaveAttribute('data-popup-open');
    });

    it('closes the menu if the user clicks patiently', async () => {
      render(MenuTriggerHost, {
        props: { scenario: 'basic', delay: 0, openOnHover: true },
      });

      const trigger = screen.getByRole('button');
      await fireEvent.mouseEnter(trigger);
      await vi.advanceTimersByTimeAsync(PATIENT_CLICK_THRESHOLD);
      await fireEvent.click(trigger);

      expect(trigger).not.toHaveAttribute('data-popup-open');

      await fireEvent.mouseLeave(trigger);
      expect(trigger).not.toHaveAttribute('data-popup-open');
    });

    it('sticks if the user clicks impatiently', async () => {
      render(MenuTriggerHost, {
        props: { scenario: 'trigger-only', delay: 0, openOnHover: true },
      });

      const trigger = screen.getByRole('button');
      await fireEvent.mouseEnter(trigger);
      await vi.advanceTimersByTimeAsync(PATIENT_CLICK_THRESHOLD - 1);
      await fireEvent.click(trigger);
      await fireEvent.mouseLeave(trigger);

      expect(trigger).toHaveAttribute('data-popup-open');
      await vi.advanceTimersByTimeAsync(1);
      expect(trigger).toHaveAttribute('data-popup-open');
    });

    it('sticks when clicked before the hover delay completes', async () => {
      render(MenuTriggerHost, {
        props: { scenario: 'hover-content', openOnHover: true, delay: 300 },
      });

      const trigger = screen.getByRole('button');
      await fireEvent.mouseEnter(trigger);
      await fireEvent.mouseMove(trigger);
      await vi.advanceTimersByTimeAsync(100);

      await fireEvent.click(trigger);
      expect(trigger).toHaveAttribute('data-popup-open');

      await fireEvent.mouseLeave(trigger);
      expect(trigger).toHaveAttribute('data-popup-open');
    });

    it('should keep the menu open when re-hovered and clicked within the patient threshold', async () => {
      render(MenuTriggerHost, {
        props: { scenario: 'hover-content', openOnHover: true, delay: 100 },
      });

      const trigger = screen.getByRole('button');
      await fireEvent.mouseEnter(trigger);
      await fireEvent.mouseMove(trigger);
      await vi.advanceTimersByTimeAsync(100);

      expect(screen.getByText('Content')).not.toBeNull();

      await vi.advanceTimersByTimeAsync(PATIENT_CLICK_THRESHOLD);
      await fireEvent.mouseLeave(trigger);
      await fireEvent.mouseEnter(trigger);
      await fireEvent.mouseMove(trigger);
      await fireEvent.click(trigger);

      expect(screen.getByText('Content')).not.toBeNull();
    });
  });

  describe('preventBaseUIHandler', () => {
    it('prevents opening the menu with a mouse when `preventBaseUIHandler` is called in onmousedown', async () => {
      const user = userEvent.setup();
      render(MenuTriggerHost, {
        props: {
          scenario: 'basic',
          onTriggerMouseDown: (event: BaseUIEvent<MouseEvent>) => event.preventBaseUIHandler(),
        },
      });

      const button = screen.getByRole('button');
      await user.click(button);

      expect(screen.queryByRole('menu', { hidden: false })).toBeNull();
    });

    it('prevents opening the menu with keyboard when `preventBaseUIHandler` is called in onclick', async () => {
      const user = userEvent.setup();
      render(MenuTriggerHost, {
        props: {
          scenario: 'basic',
          onTriggerClick: (event: BaseUIEvent<MouseEvent>) => event.preventBaseUIHandler(),
        },
      });

      const button = screen.getByRole('button');
      button.focus();
      await tick();
      await user.keyboard('{Enter}');

      expect(screen.queryByRole('menu', { hidden: false })).toBeNull();
    });
  });

  it('does not have role prop inside a Popover', () => {
    render(MenuTriggerHost, { props: { scenario: 'inside-popover' } });
    const button = screen.getByTestId('menu-trigger');
    expect(button).not.toHaveAttribute('role');
  });

  it('has a role prop inside a Popover when not a native button', () => {
    render(MenuTriggerHost, { props: { scenario: 'inside-popover', nonNative: true } });
    const button = screen.getByTestId('menu-trigger');
    expect(button).toHaveAttribute('role', 'button');
  });
});
