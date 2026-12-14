import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Select } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import SelectConformanceWrapper from '../__fixtures__/SelectConformanceWrapper.svelte';
import SelectTriggerHost from '../__fixtures__/SelectTriggerHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<Select.Trigger />', () => {
  describeConformance(Select.Trigger, () => ({
    refInstanceof: window.HTMLButtonElement,
    wrapper: SelectConformanceWrapper,
    wrapperProps: { mode: 'root-open' },
    isButtonLike: true,
  }));

  it('throws a descriptive error when rendered outside <Select.Root>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(SelectTriggerHost, { mode: 'outside' })).toThrow(
        'Base UI: SelectRootContext is missing. Select parts must be placed within <Select.Root>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('keeps a non-aligned popup open when focus lands on the trigger', async () => {
    const onOpenChange = vi.fn();

    render(SelectTriggerHost, { mode: 'focus-non-aligned', onOpenChange });

    const trigger = screen.getByTestId('trigger');
    fireEvent.focus(trigger);

    await waitFor(() => {
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  describe('releasing the opening press', () => {
    async function pressTrigger() {
      render(SelectTriggerHost, { mode: 'press-release' });

      const trigger = screen.getByTestId('trigger');
      trigger.getBoundingClientRect = () =>
        ({
          x: 100,
          y: 100,
          width: 100,
          height: 40,
          top: 100,
          left: 100,
          right: 200,
          bottom: 140,
          toJSON: () => ({}),
        }) as DOMRect;

      fireEvent.pointerDown(trigger, { pointerType: 'mouse', button: 0 });
      fireEvent.mouseDown(trigger, { button: 0 });
      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
      });
      // Wait for the 0ms timeoutMouseDown listener to register on document
      await new Promise((resolve) => setTimeout(resolve, 20));
      return trigger;
    }

    it('keeps the popup open when the press slips up to 5px off the trigger', async () => {
      const trigger = await pressTrigger();

      fireEvent.mouseUp(document.body, { button: 0, clientX: 96, clientY: 120 });
      await Promise.resolve();

      expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });

    it('closes the popup when the press is dragged off the trigger and released', async () => {
      const trigger = await pressTrigger();

      fireEvent.mouseUp(document.body, { button: 0, clientX: 94, clientY: 120 });

      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
      });
    });
  });

  describe('disabled state', () => {
    it('is removed from the tab order when disabled and not rendered as a button', () => {
      render(SelectTriggerHost, { mode: 'disabled-non-native' });

      expect(screen.getByTestId('trigger')).toHaveAttribute('tabindex', '-1');
    });

    it('cannot be focused when disabled', async () => {
      const user = userEvent.setup();
      render(SelectTriggerHost, { mode: 'disabled-focus' });

      const trigger = screen.getByTestId('trigger');
      expect(trigger).toHaveAttribute('data-disabled');

      await user.keyboard('[Tab]');

      expect(trigger).not.toHaveFocus();
    });

    it('does not toggle the popup when disabled', async () => {
      const handleOpenChange = vi.fn();
      render(SelectTriggerHost, { mode: 'disabled-toggle', onOpenChange: handleOpenChange });

      const trigger = screen.getByTestId('trigger');
      fireEvent.click(trigger);

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });
      expect(handleOpenChange).not.toHaveBeenCalled();
    });
  });

  describe('placeholder state', () => {
    it('should have the data-placeholder attribute when provided `null` value', () => {
      render(SelectTriggerHost, { mode: 'placeholder-null' });

      const trigger = screen.getByTestId('trigger');
      const value = screen.getByTestId('value');

      expect(trigger).toHaveAttribute('data-placeholder');
      expect(value).toHaveAttribute('data-placeholder');
    });

    it('should have the data-placeholder attribute when provided custom property with `itemToStringValue`', () => {
      render(SelectTriggerHost, { mode: 'placeholder-custom-to-string' });

      const trigger = screen.getByTestId('trigger');
      const value = screen.getByTestId('value');

      expect(trigger).toHaveAttribute('data-placeholder');
      expect(value).toHaveAttribute('data-placeholder');
      expect(value.textContent).toBe('Default');
    });

    it('should have the data-placeholder attribute when provided { value: null }', () => {
      render(SelectTriggerHost, { mode: 'placeholder-null-item' });

      const trigger = screen.getByTestId('trigger');
      const value = screen.getByTestId('value');

      expect(trigger).toHaveAttribute('data-placeholder');
      expect(value).toHaveAttribute('data-placeholder');
      expect(value.textContent).toBe('Select font');
    });

    it('should not have the data-placeholder attribute when provided a value', () => {
      render(SelectTriggerHost, { mode: 'placeholder-with-value' });

      const trigger = screen.getByTestId('trigger');
      const value = screen.getByTestId('value');

      expect(trigger).not.toHaveAttribute('data-placeholder');
      expect(value).not.toHaveAttribute('data-placeholder');
    });

    it('should not have the data-placeholder attribute when multiple mode has a default value', () => {
      render(SelectTriggerHost, { mode: 'placeholder-multiple-default' });

      const trigger = screen.getByTestId('trigger');
      const value = screen.getByTestId('value');

      expect(trigger).not.toHaveAttribute('data-placeholder');
      expect(value).not.toHaveAttribute('data-placeholder');
    });
  });

  describe('style hooks', () => {
    it('should have the data-popup-open and data-pressed attributes when open', async () => {
      const user = userEvent.setup();
      render(SelectTriggerHost, { mode: 'open-pressed' });

      const trigger = screen.getByRole('combobox');
      await user.click(trigger);

      await waitFor(() => {
        expect(trigger).toHaveAttribute('data-popup-open');
      });
      expect(trigger).toHaveAttribute('data-pressed');
    });
  });

  describe('prop: required', () => {
    it('sets aria-required attribute when required', () => {
      render(SelectTriggerHost, { mode: 'required' });

      const trigger = screen.getByTestId('trigger');
      expect(trigger).toHaveAttribute('aria-required', 'true');
    });
  });
});
