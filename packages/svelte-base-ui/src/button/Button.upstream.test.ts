import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Button, ButtonDataAttributes } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import ButtonUpstreamHost from './__fixtures__/ButtonUpstreamHost.svelte';

describe('<Button /> (upstream)', () => {
  describeConformance(Button, () => ({
    refInstanceof: window.HTMLButtonElement,
    renderTag: 'button',
    isButtonLike: true,
  }));

  describe('prop: nativeButton', () => {
    it('custom link element: Space activates the link without scrolling the page', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();

      render(ButtonUpstreamHost, {
        scenario: 'custom-link',
        onclick: handleClick,
      });

      const link = screen.getByRole('button', { name: 'Go' });
      expect(link.tagName).toBe('A');

      await user.keyboard('[Tab]');
      expect(link).toHaveFocus();

      // `fireEvent` returns false when `preventDefault()` was called, i.e. no page scroll.
      expect(await fireEvent.keyDown(link, { key: ' ' })).toBe(false);
      await fireEvent.keyUp(link, { key: ' ' });

      expect(handleClick).toHaveBeenCalledTimes(1);
      await waitFor(() => {
        expect(window.location.hash).toBe('#target');
      });
    });

    it('custom element: applies button semantics and dispatches real clicks from keyboard activation', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      const handleRenderClick = vi.fn();
      const handleCaptureClick = vi.fn();
      const handleAncestorClick = vi.fn();

      render(ButtonUpstreamHost, {
        scenario: 'custom-span-bubble',
        onclick: handleClick,
        onRenderClick: handleRenderClick,
        onCaptureClick: handleCaptureClick,
        onAncestorClick: handleAncestorClick,
      });

      const button = screen.getByRole('button', { name: 'Save' });

      expect(button.tagName).toBe('SPAN');
      expect(button).toHaveAttribute('role', 'button');
      expect(button).toHaveAttribute('tabindex', '0');

      await user.keyboard('[Tab]');
      expect(button).toHaveFocus();

      await user.keyboard('[Enter]');
      await user.keyboard('[Space]');

      expect(handleCaptureClick).toHaveBeenCalledTimes(2);
      expect(handleRenderClick).toHaveBeenCalledTimes(2);
      expect(handleClick).toHaveBeenCalledTimes(2);
      expect(handleAncestorClick).toHaveBeenCalledTimes(2);
    });

    it('custom element: keyboard activation clicks carry modifier key state', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();

      render(ButtonUpstreamHost, {
        scenario: 'custom-span-modifier',
        onclick: handleClick,
      });

      const button = screen.getByRole('button', { name: 'Save' });

      await user.keyboard('[Tab]');
      expect(button).toHaveFocus();

      await user.keyboard('{Shift>}[Enter]{/Shift}');

      expect(handleClick).toHaveBeenCalledTimes(1);
      expect(handleClick.mock.calls[0][0].shiftKey).toBe(true);
    });
  });

  describe('prop: disabled', () => {
    it('native button: uses the disabled attribute and is not focusable', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      const handleMouseDown = vi.fn();
      const handlePointerDown = vi.fn();
      const handleKeyDown = vi.fn();

      render(ButtonUpstreamHost, {
        scenario: 'native-disabled',
        onclick: handleClick,
        onmousedown: handleMouseDown,
        onpointerdown: handlePointerDown,
        onkeydown: handleKeyDown,
      });

      const button = screen.getByRole('button');

      expect(button).toHaveAttribute('disabled');
      expect(button).toHaveAttribute(ButtonDataAttributes.disabled);
      expect(button).not.toHaveAttribute('aria-disabled');

      await user.keyboard('[Tab]');
      expect(button).not.toHaveFocus();

      await user.click(button);
      await user.keyboard('[Space]');
      await user.keyboard('[Enter]');

      expect(handleClick.mock.calls.length).toBe(0);
      expect(handleMouseDown.mock.calls.length).toBe(0);
      expect(handlePointerDown.mock.calls.length).toBe(0);
      expect(handleKeyDown.mock.calls.length).toBe(0);
    });

    it('custom element: applies aria-disabled and is not focusable', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      const handleMouseDown = vi.fn();
      const handlePointerDown = vi.fn();
      const handleKeyDown = vi.fn();

      render(ButtonUpstreamHost, {
        scenario: 'custom-disabled',
        onclick: handleClick,
        onmousedown: handleMouseDown,
        onpointerdown: handlePointerDown,
        onkeydown: handleKeyDown,
      });

      const button = screen.getByRole('button');

      expect(button).not.toHaveAttribute('disabled');
      expect(button).toHaveAttribute(ButtonDataAttributes.disabled);
      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).toHaveAttribute('tabindex', '-1');

      await user.keyboard('[Tab]');
      expect(button).not.toHaveFocus();

      await user.click(button);
      await user.keyboard('[Space]');
      await user.keyboard('[Enter]');

      expect(handleClick.mock.calls.length).toBe(0);
      expect(handleMouseDown.mock.calls.length).toBe(0);
      expect(handlePointerDown.mock.calls.length).toBe(0);
      expect(handleKeyDown.mock.calls.length).toBe(0);
    });
  });

  describe('prop: focusableWhenDisabled', () => {
    it('native button: prevents interactions but remains focusable', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      const handleMouseDown = vi.fn();
      const handlePointerDown = vi.fn();
      const handleKeyDown = vi.fn();

      render(ButtonUpstreamHost, {
        scenario: 'native-focusable-disabled',
        onclick: handleClick,
        onmousedown: handleMouseDown,
        onpointerdown: handlePointerDown,
        onkeydown: handleKeyDown,
      });

      const button = screen.getByRole('button');

      expect(button).not.toHaveAttribute('disabled');
      expect(button).toHaveAttribute(ButtonDataAttributes.disabled);
      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).toHaveAttribute('tabindex', '0');

      await user.keyboard('[Tab]');
      expect(button).toHaveFocus();

      await user.click(button);
      await user.keyboard('[Space]');
      await user.keyboard('[Enter]');

      expect(handleClick.mock.calls.length).toBe(0);
      expect(handleMouseDown.mock.calls.length).toBe(0);
      expect(handlePointerDown.mock.calls.length).toBe(0);
      expect(handleKeyDown.mock.calls.length).toBe(0);
    });

    it('keeps focus and suppresses interactions after becoming disabled', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();

      render(ButtonUpstreamHost, {
        scenario: 'becomes-disabled',
        onclick: handleClick,
      });

      const button = screen.getByRole('button', { name: 'Save' });

      await user.keyboard('[Tab]');
      expect(button).toHaveFocus();

      await user.click(button);

      expect(handleClick).toHaveBeenCalledTimes(1);
      expect(button).toHaveFocus();
      expect(button).toHaveAttribute('aria-disabled', 'true');

      await user.click(button);
      await user.keyboard('[Enter]');
      await user.keyboard('[Space]');

      expect(handleClick).toHaveBeenCalledTimes(1);
      expect(button).toHaveFocus();
    });

    it('custom element: prevents interactions but remains focusable', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      const handleMouseDown = vi.fn();
      const handlePointerDown = vi.fn();
      const handleKeyDown = vi.fn();

      render(ButtonUpstreamHost, {
        scenario: 'custom-focusable-disabled',
        onclick: handleClick,
        onmousedown: handleMouseDown,
        onpointerdown: handlePointerDown,
        onkeydown: handleKeyDown,
      });

      const button = screen.getByRole('button');

      expect(button).not.toHaveAttribute('disabled');
      expect(button).toHaveAttribute(ButtonDataAttributes.disabled);
      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).toHaveAttribute('tabindex', '0');

      await user.keyboard('[Tab]');
      expect(button).toHaveFocus();

      await user.click(button);
      await user.keyboard('[Space]');
      await user.keyboard('[Enter]');

      expect(handleClick.mock.calls.length).toBe(0);
      expect(handleMouseDown.mock.calls.length).toBe(0);
      expect(handlePointerDown.mock.calls.length).toBe(0);
      expect(handleKeyDown.mock.calls.length).toBe(0);
    });
  });
});
