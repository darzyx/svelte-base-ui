import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { flushSync, tick } from 'svelte';
import { Popover } from '../index.js';
import { PATIENT_CLICK_THRESHOLD } from '../../internals/constants.js';
import { describeConformance } from '../../test/describeConformance.js';
import PopoverPartWrapper from '../__fixtures__/PopoverPartWrapper.svelte';
import PopoverTriggerHost from './__fixtures__/PopoverTriggerHost.svelte';

describe('<Popover.Trigger />', () => {
  describeConformance(Popover.Trigger, () => ({
    refInstanceof: window.HTMLButtonElement,
    wrapper: PopoverPartWrapper,
    wrapperProps: { level: 'root' },
    renderTag: 'button',
    isButtonLike: true,
  }));

  it('throws a descriptive error when rendered without a root or a handle', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(PopoverTriggerHost, { scenario: 'orphan' })).toThrow(
        'Base UI: <Popover.Trigger> must be either used within a <Popover.Root> component or provided with a handle.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  describe('prop: disabled', () => {
    it('disables the popover', async () => {
      const user = userEvent.setup();
      render(PopoverTriggerHost, { scenario: 'disabled' });

      const trigger = screen.getByRole('button');
      expect(trigger).toHaveAttribute('disabled');
      expect(trigger).toHaveAttribute('data-disabled');

      await user.click(trigger);
      expect(screen.queryByText('Content')).toBe(null);

      await user.keyboard('[Tab]');
      expect(document.activeElement).not.toBe(trigger);
    });

    it('custom element', async () => {
      const user = userEvent.setup();
      render(PopoverTriggerHost, { scenario: 'disabled-custom' });

      const trigger = screen.getByRole('button');
      expect(trigger).not.toHaveAttribute('disabled');
      expect(trigger).toHaveAttribute('data-disabled');
      expect(trigger).toHaveAttribute('aria-disabled', 'true');

      await user.click(trigger);
      expect(screen.queryByText('Content')).toBe(null);

      await user.keyboard('[Tab]');
      expect(document.activeElement).not.toBe(trigger);
    });

    it('does not open on hover when disabled', async () => {
      const user = userEvent.setup();
      render(PopoverTriggerHost, { scenario: 'disabled-hover' });

      const trigger = screen.getByRole('button');
      expect(trigger).toHaveAttribute('data-disabled');

      await user.hover(trigger);
      await tick();

      expect(screen.queryByText('Content')).toBe(null);
      expect(trigger).not.toHaveAttribute('data-popup-open');
    });
  });

  describe('openOnHover opened by touch', () => {
    function pressTrigger(trigger: HTMLElement, pointerType: 'mouse' | 'touch') {
      flushSync(() => {
        fireEvent.pointerDown(trigger, { pointerType });
        fireEvent.mouseDown(trigger);
        fireEvent.click(trigger, { detail: 1 });
      });
    }

    function hoverTrigger(trigger: HTMLElement) {
      fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
      fireEvent.mouseEnter(trigger);
      fireEvent.mouseMove(trigger);
    }

    it('keeps ownership on the tapped trigger when a sibling trigger is hovered', async () => {
      render(PopoverTriggerHost, { scenario: 'multi-touch-hover' });

      const one = screen.getByRole('button', { name: 'One' });
      const two = screen.getByRole('button', { name: 'Two' });

      pressTrigger(one, 'touch');
      await tick();

      expect(screen.getByTestId('content')).toHaveTextContent('One');

      hoverTrigger(two);
      await tick();

      expect(screen.getByTestId('content')).toHaveTextContent('One');
      expect(two).toHaveAttribute('aria-expanded', 'false');
    });

    it('hands ownership to a hovered sibling trigger when opened by mouse', async () => {
      render(PopoverTriggerHost, { scenario: 'multi-touch-hover' });

      const one = screen.getByRole('button', { name: 'One' });
      const two = screen.getByRole('button', { name: 'Two' });

      pressTrigger(one, 'mouse');
      await tick();

      expect(screen.getByTestId('content')).toHaveTextContent('One');

      hoverTrigger(two);
      await tick();

      expect(screen.getByTestId('content')).toHaveTextContent('Two');
      expect(two).toHaveAttribute('aria-expanded', 'true');
    });
  });

  describe('style hooks', () => {
    it('should have the data-popup-open and data-pressed attributes when open by clicking', async () => {
      render(PopoverTriggerHost, { scenario: 'style-click' });

      const trigger = screen.getByRole('button');

      trigger.click();
      await tick();

      expect(trigger).toHaveAttribute('data-popup-open');
      expect(trigger).toHaveAttribute('data-pressed');
    });

    it('should have the data-popup-open but not the data-pressed attribute when open by hover', async () => {
      const user = userEvent.setup();
      render(PopoverTriggerHost, { scenario: 'style-hover' });

      const trigger = screen.getByRole('button');

      await user.hover(trigger);

      expect(trigger).toHaveAttribute('data-popup-open');
      expect(trigger).not.toHaveAttribute('data-pressed');
    });

    it('should not have the data-popup-open and data-pressed attributes when open by click when `openOnHover=true` and `delay=0`', async () => {
      const user = userEvent.setup();
      render(PopoverTriggerHost, { scenario: 'style-hover-click-delay0' });

      const trigger = screen.getByRole('button');

      await user.hover(trigger);

      trigger.click();
      await tick();

      expect(trigger).toHaveAttribute('data-popup-open');
    });

    it('should have the data-popup-open and data-pressed attributes when open by click when `openOnHover=true`', async () => {
      const user = userEvent.setup();
      render(PopoverTriggerHost, { scenario: 'style-hover-click' });

      const trigger = screen.getByRole('button');

      await user.hover(trigger);
      trigger.click();
      await tick();

      expect(trigger).toHaveAttribute('data-popup-open');
      expect(trigger).toHaveAttribute('data-pressed');
    });
  });

  describe('impatient clicks with `openOnHover=true`', () => {
    it('closes the popover if the user clicks patiently', async () => {
      vi.useFakeTimers();
      try {
        render(PopoverTriggerHost, { scenario: 'patient-click' });

        const trigger = screen.getByRole('button');

        fireEvent.mouseEnter(trigger);
        await tick();

        await vi.advanceTimersByTimeAsync(PATIENT_CLICK_THRESHOLD);

        fireEvent.click(trigger);
        await tick();

        expect(trigger).not.toHaveAttribute('data-popup-open');

        // Leaving the trigger afterwards doesn't reopen it.
        fireEvent.mouseLeave(trigger);
        await tick();

        expect(trigger).not.toHaveAttribute('data-popup-open');
      } finally {
        vi.useRealTimers();
      }
    });

    it('sticks if the user clicks impatiently', async () => {
      vi.useFakeTimers();
      try {
        render(PopoverTriggerHost, { scenario: 'patient-click' });

        const trigger = screen.getByRole('button');

        fireEvent.mouseEnter(trigger);
        await tick();

        // The hover opened the popover, so the click below lands on an open popover.
        expect(trigger).toHaveAttribute('data-popup-open');

        await vi.advanceTimersByTimeAsync(PATIENT_CLICK_THRESHOLD - 1);

        fireEvent.click(trigger);
        await tick();

        expect(trigger).toHaveAttribute('data-popup-open');

        fireEvent.mouseLeave(trigger);
        await tick();

        expect(trigger).toHaveAttribute('data-popup-open');

        await vi.advanceTimersByTimeAsync(1);
        await tick();

        expect(trigger).toHaveAttribute('data-popup-open');
      } finally {
        vi.useRealTimers();
      }
    });

    it('sticks when clicked before the hover delay completes', async () => {
      vi.useFakeTimers();
      try {
        render(PopoverTriggerHost, { scenario: 'hover-delay-300' });

        const trigger = screen.getByRole('button');

        fireEvent.mouseEnter(trigger);
        fireEvent.mouseMove(trigger);

        await vi.advanceTimersByTimeAsync(100);

        // User clicks impatiently to open
        fireEvent.click(trigger);
        await tick();

        expect(trigger).toHaveAttribute('data-popup-open');

        fireEvent.mouseLeave(trigger);
        await tick();

        expect(trigger).toHaveAttribute('data-popup-open');
      } finally {
        vi.useRealTimers();
      }
    });

    it('should keep the popover open when re-hovered and clicked within the patient threshold', async () => {
      vi.useFakeTimers();
      try {
        render(PopoverTriggerHost, { scenario: 'hover-delay-100' });

        const trigger = screen.getByRole('button');

        fireEvent.mouseEnter(trigger);
        fireEvent.mouseMove(trigger);

        await vi.advanceTimersByTimeAsync(100);
        await tick();

        expect(screen.getByText('Content')).not.toBe(null);

        await vi.advanceTimersByTimeAsync(PATIENT_CLICK_THRESHOLD);

        fireEvent.mouseLeave(trigger);
        fireEvent.mouseEnter(trigger);
        fireEvent.mouseMove(trigger);

        fireEvent.click(trigger);
        await tick();
        expect(screen.getByText('Content')).not.toBe(null);
      } finally {
        vi.useRealTimers();
      }
    });
  });
});
