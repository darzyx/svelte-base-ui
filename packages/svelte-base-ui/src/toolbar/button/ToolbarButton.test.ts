import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Toolbar } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ToolbarButtonUpstreamHost from './__fixtures__/ToolbarButtonUpstreamHost.svelte';

describe('<Toolbar.Button />', () => {
  describeConformance(Toolbar.Button, () => ({
    wrapper: Toolbar.Root,
    refInstanceof: window.HTMLButtonElement,
    renderTag: 'button',
    isButtonLike: true,
  }));

  describe('prop: nativeButton', () => {
    it('custom element: dispatches real clicks from Space keyboard activation', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      const handleRenderClick = vi.fn();
      const handleCaptureClick = vi.fn();
      const handleAncestorClick = vi.fn();

      render(ToolbarButtonUpstreamHost, {
        scenario: 'custom-span',
        onclick: handleClick,
        onRenderClick: handleRenderClick,
        onCaptureClick: handleCaptureClick,
        onAncestorClick: handleAncestorClick,
      });

      const button = screen.getByRole('button', { name: 'Save' });

      await user.keyboard('[Tab]');
      expect(button).toHaveFocus();

      await user.keyboard('[Space]');

      expect(handleCaptureClick).toHaveBeenCalledTimes(1);
      expect(handleRenderClick).toHaveBeenCalledTimes(1);
      expect(handleClick).toHaveBeenCalledTimes(1);
      expect(handleAncestorClick).toHaveBeenCalledTimes(1);
    });

    it('custom element: dispatches real clicks from Enter keyboard activation', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      const handleRenderClick = vi.fn();
      const handleCaptureClick = vi.fn();
      const handleAncestorClick = vi.fn();

      render(ToolbarButtonUpstreamHost, {
        scenario: 'custom-span',
        onclick: handleClick,
        onRenderClick: handleRenderClick,
        onCaptureClick: handleCaptureClick,
        onAncestorClick: handleAncestorClick,
      });

      const button = screen.getByRole('button', { name: 'Save' });

      await user.keyboard('[Tab]');
      expect(button).toHaveFocus();

      await user.keyboard('[Enter]');

      expect(handleCaptureClick).toHaveBeenCalledTimes(1);
      expect(handleRenderClick).toHaveBeenCalledTimes(1);
      expect(handleClick).toHaveBeenCalledTimes(1);
      expect(handleAncestorClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('prop: disabled', () => {
    it('disables the button', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      const handleMouseDown = vi.fn().mockName('handleMouseDown');
      const handlePointerDown = vi.fn();
      const handleKeyDown = vi.fn();

      render(ToolbarButtonUpstreamHost, {
        scenario: 'disabled',
        onclick: handleClick,
        onmousedown: handleMouseDown,
        onpointerdown: handlePointerDown,
        onkeydown: handleKeyDown,
      });

      const button = screen.getByRole('button');

      expect(button).not.toHaveAttribute('disabled');
      expect(button).toHaveAttribute('data-disabled');
      expect(button).toHaveAttribute('aria-disabled', 'true');

      await user.click(button);
      await user.keyboard('[Space]');
      await user.keyboard('[Enter]');
      expect(handleClick).toHaveBeenCalledTimes(0);
      expect(handleMouseDown).toHaveBeenCalledTimes(0);
      expect(handlePointerDown).toHaveBeenCalledTimes(0);
      expect(handleKeyDown).toHaveBeenCalledTimes(0);
    });

    it('uses the disabled attribute when focusableWhenDisabled is false', () => {
      render(ToolbarButtonUpstreamHost, { scenario: 'disabled-non-focusable' });

      const button = screen.getByRole('button');

      expect(button).toHaveAttribute('disabled');
      expect(button).toHaveAttribute('data-disabled');
      expect(button).not.toHaveAttribute('aria-disabled');
    });
  });

  describe('rendering other Base UI components', () => {
    describe('Switch', () => {
      it('renders a switch', () => {
        const spy = vi
          .spyOn(console, 'error')
          .mockName('console.error')
          .mockImplementation(() => {});

        try {
          render(ToolbarButtonUpstreamHost, { scenario: 'switch-render' });

          expect(console.error).toHaveBeenCalledTimes(1);
          expect(console.error).toHaveBeenCalledWith(
            expect.stringContaining(
              'Base UI: A component that acts as a button expected a native <button> because ' +
                'the `nativeButton` prop is true.',
            ),
          );

          expect(screen.getByTestId('button')).toBe(screen.getByRole('switch'));
        } finally {
          spy.mockRestore();
        }
      });

      it('handles interactions', async () => {
        const spy = vi
          .spyOn(console, 'error')
          .mockName('console.error')
          .mockImplementation(() => {});

        try {
          const user = userEvent.setup();
          const handleCheckedChange = vi.fn();
          const handleClick = vi.fn();

          render(ToolbarButtonUpstreamHost, {
            scenario: 'switch-interact',
            onclick: handleClick,
            onCheckedChange: handleCheckedChange,
          });

          expect(console.error).toHaveBeenCalledTimes(1);

          const switchElement = screen.getByRole('switch');
          expect(switchElement).toHaveAttribute('data-unchecked');

          await user.keyboard('[Tab]');
          expect(switchElement).toHaveAttribute('tabindex', '0');

          await user.click(switchElement);
          expect(handleCheckedChange).toHaveBeenCalledTimes(1);
          expect(handleClick).toHaveBeenCalledTimes(1);
          expect(switchElement).toHaveAttribute('data-checked');

          await user.keyboard('[Enter]');
          expect(handleCheckedChange).toHaveBeenCalledTimes(2);
          expect(handleClick).toHaveBeenCalledTimes(2);
          expect(switchElement).toHaveAttribute('data-unchecked');

          await user.keyboard('[Space]');
          expect(handleCheckedChange).toHaveBeenCalledTimes(3);
          expect(handleClick).toHaveBeenCalledTimes(3);
          expect(switchElement).toHaveAttribute('data-checked');
        } finally {
          spy.mockRestore();
        }
      });

      it('disabled state', async () => {
        const spy = vi
          .spyOn(console, 'error')
          .mockName('console.error')
          .mockImplementation(() => {});

        try {
          const user = userEvent.setup();
          const handleCheckedChange = vi.fn();
          const handleClick = vi.fn();

          render(ToolbarButtonUpstreamHost, {
            scenario: 'switch-disabled',
            onclick: handleClick,
            onCheckedChange: handleCheckedChange,
          });

          expect(console.error).toHaveBeenCalledTimes(1);

          const switchElement = screen.getByRole('switch');

          expect(switchElement).not.toHaveAttribute('disabled');
          expect(switchElement).toHaveAttribute('data-disabled');
          expect(switchElement).toHaveAttribute('aria-disabled', 'true');

          await user.keyboard('[Tab]');
          expect(switchElement).toHaveAttribute('tabindex', '0');

          await user.keyboard('[Enter]');
          expect(handleCheckedChange).toHaveBeenCalledTimes(0);
          expect(handleClick).toHaveBeenCalledTimes(0);

          await user.keyboard('[Space]');
          expect(handleCheckedChange).toHaveBeenCalledTimes(0);
          expect(handleClick).toHaveBeenCalledTimes(0);

          await user.click(switchElement);
          expect(handleCheckedChange).toHaveBeenCalledTimes(0);
          expect(handleClick).toHaveBeenCalledTimes(0);
        } finally {
          spy.mockRestore();
        }
      });
    });

    describe('Menu', () => {
      it('renders a menu trigger', () => {
        render(ToolbarButtonUpstreamHost, { scenario: 'menu-render' });

        expect(screen.getByTestId('button')).toHaveAttribute('aria-haspopup', 'menu');
      });

      it('handles interactions', async () => {
        const user = userEvent.setup();
        const handleOpenChange = vi.fn();
        const handleClick = vi.fn();

        render(ToolbarButtonUpstreamHost, {
          scenario: 'menu-interact',
          onOpenChange: handleOpenChange,
          onclick: handleClick,
        });

        expect(screen.queryByRole('menu')).toBe(null);

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await user.keyboard('[Tab]');
        expect(trigger).toHaveFocus();

        await user.keyboard('[Enter]');
        expect(handleClick).toHaveBeenCalledTimes(1);
        expect(handleOpenChange).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole('menu')).not.toBe(null);

        await waitFor(() => {
          expect(screen.getByTestId('item-1')).toHaveFocus();
        });

        await user.keyboard('[ArrowDown]');
        await waitFor(() => {
          expect(screen.getByTestId('item-2')).toHaveFocus();
        });

        await user.keyboard('[ArrowDown]');
        await waitFor(() => {
          expect(screen.getByTestId('item-3')).toHaveFocus();
        });

        await user.keyboard('[ArrowUp]');
        await waitFor(() => {
          expect(screen.getByTestId('item-2')).toHaveFocus();
        });

        await user.keyboard('[Escape]');
        await waitFor(() => {
          expect(screen.queryByRole('menu')).toBe(null);
        });

        expect(handleOpenChange).toHaveBeenCalledTimes(2);

        await waitFor(() => {
          expect(trigger).toHaveFocus();
        });
      });

      it('disabled state', async () => {
        const user = userEvent.setup();
        const handleOpenChange = vi.fn();
        const handleClick = vi.fn();

        render(ToolbarButtonUpstreamHost, {
          scenario: 'menu-disabled',
          onOpenChange: handleOpenChange,
          onclick: handleClick,
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        expect(trigger).not.toHaveAttribute('disabled');
        expect(trigger).toHaveAttribute('data-disabled');
        expect(trigger).toHaveAttribute('aria-disabled', 'true');

        expect(screen.queryByRole('menu')).toBe(null);

        await user.keyboard('[Tab]');
        expect(trigger).toHaveFocus();

        await user.keyboard('[Enter]');
        await user.keyboard('[Space]');
        await user.keyboard('[ArrowUp]');
        await user.keyboard('[ArrowDown]');

        expect(handleClick).toHaveBeenCalledTimes(0);
        expect(handleOpenChange).toHaveBeenCalledTimes(0);
        expect(screen.queryByRole('menu')).toBe(null);
      });
    });

    describe('Select', () => {
      it('renders a select trigger', () => {
        render(ToolbarButtonUpstreamHost, { scenario: 'select-render' });

        const trigger = screen.getByTestId('button');
        expect(trigger).toBe(screen.getByRole('combobox'));
        expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
      });

      it('handles interactions', async () => {
        const user = userEvent.setup();
        const handleValueChange = vi.fn();

        render(ToolbarButtonUpstreamHost, {
          scenario: 'select-interact',
          onValueChange: handleValueChange,
        });

        expect(screen.queryByRole('listbox')).toBe(null);

        const trigger = screen.getByTestId('button');
        await user.keyboard('[Tab]');
        expect(trigger).toHaveFocus();

        await user.keyboard('[ArrowDown]');
        expect(screen.queryByRole('listbox')).toBe(screen.getByTestId('popup'));
        await waitFor(() => {
          expect(screen.getByRole('option', { name: 'a' })).toHaveFocus();
        });

        await user.keyboard('[ArrowDown]');
        await waitFor(() => {
          expect(screen.getByRole('option', { name: 'b' })).toHaveFocus();
        });

        await user.keyboard('[Enter]');
        await waitFor(() => {
          expect(screen.queryByRole('listbox')).toBe(null);
        });

        await waitFor(() => {
          expect(trigger).toHaveFocus();
        });

        expect(handleValueChange).toHaveBeenCalledTimes(1);
        expect(handleValueChange).toHaveBeenCalledWith('b', expect.anything());
      });

      it('disabled state', async () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
        try {
          const user = userEvent.setup();
          const onValueChange = vi.fn();
          const onOpenChange = vi.fn();

          render(ToolbarButtonUpstreamHost, {
            scenario: 'select-disabled',
            onValueChange,
            onOpenChange,
          });

          expect(screen.queryByRole('listbox')).toBe(null);

          const trigger = screen.getByRole('combobox');
          expect(trigger).not.toHaveAttribute('disabled');
          expect(trigger).toHaveAttribute('data-disabled');
          expect(trigger).toHaveAttribute('aria-disabled', 'true');

          await user.keyboard('[Tab]');
          expect(trigger).toHaveFocus();

          expect(onOpenChange).toHaveBeenCalledTimes(0);
          expect(onValueChange).toHaveBeenCalledTimes(0);

          await user.keyboard('[ArrowUp]');
          await user.keyboard('[ArrowDown]');
          await user.keyboard('[Enter]');
          await user.keyboard('[Space]');

          expect(onOpenChange).toHaveBeenCalledTimes(0);
          expect(onValueChange).toHaveBeenCalledTimes(0);
          expect(spy).toHaveBeenCalledWith(
            expect.stringContaining(
              'Base UI: A component that acts as a button expected a non-<button> because ' +
                'the `nativeButton` prop is false.',
            ),
          );
        } finally {
          spy.mockRestore();
        }
      });
    });

    describe('Dialog', () => {
      it('renders a dialog trigger', () => {
        render(ToolbarButtonUpstreamHost, { scenario: 'dialog-render' });

        expect(screen.getByTestId('trigger')).toBe(screen.getByRole('button'));
      });

      it('handles interactions', async () => {
        const user = userEvent.setup();
        const onOpenChange = vi.fn();

        render(ToolbarButtonUpstreamHost, {
          scenario: 'dialog-interact',
          onOpenChange,
        });

        expect(screen.queryByText('title text')).toBe(null);

        const trigger = screen.getByRole('button');
        await user.keyboard('[Tab]');
        expect(trigger).toHaveFocus();
        expect(onOpenChange).toHaveBeenCalledTimes(0);

        await user.keyboard('[Enter]');
        expect(screen.queryByText('title text')).not.toBe(null);
        expect(onOpenChange).toHaveBeenCalledTimes(1);
        expect(onOpenChange).toHaveBeenNthCalledWith(1, true, expect.anything());

        await user.keyboard('[Escape]');
        expect(screen.queryByText('title text')).toBe(null);
        expect(onOpenChange).toHaveBeenCalledTimes(2);
        expect(onOpenChange).toHaveBeenNthCalledWith(2, false, expect.anything());

        await waitFor(() => {
          expect(trigger).toHaveFocus();
        });
      });

      it('disabled state', async () => {
        const user = userEvent.setup();
        const onOpenChange = vi.fn();

        render(ToolbarButtonUpstreamHost, {
          scenario: 'dialog-disabled',
          onOpenChange,
        });

        expect(screen.queryByText('title text')).toBe(null);

        const trigger = screen.getByRole('button');
        expect(trigger).not.toHaveAttribute('disabled');
        expect(trigger).toHaveAttribute('data-disabled');
        expect(trigger).toHaveAttribute('aria-disabled', 'true');

        await user.keyboard('[Tab]');
        expect(trigger).toHaveFocus();
        expect(onOpenChange).toHaveBeenCalledTimes(0);

        await user.keyboard('[Enter]');
        await user.keyboard('[Space]');
        await user.keyboard('[ArrowUp]');
        await user.keyboard('[ArrowDown]');
        expect(onOpenChange).toHaveBeenCalledTimes(0);
      });

      it('prevents composite keydowns from escaping', async () => {
        const user = userEvent.setup();
        render(ToolbarButtonUpstreamHost, { scenario: 'dialog-keydown-escape' });

        expect(screen.queryByRole('dialog')).toBe(null);

        const trigger = screen.getByRole('button', { name: 'dialog' });
        await user.click(trigger);

        await waitFor(() => {
          expect(screen.queryByRole('dialog')).toHaveFocus();
        });

        await user.keyboard('{ArrowRight}');

        expect(screen.getByRole('dialog')).toHaveFocus();
        expect(screen.getByRole('button', { name: 'empty' })).not.toHaveFocus();
      });
    });

    describe('AlertDialog', () => {
      it('handles interactions', async () => {
        const user = userEvent.setup();
        const onOpenChange = vi.fn();

        render(ToolbarButtonUpstreamHost, {
          scenario: 'alert-dialog-interact',
          onOpenChange,
        });

        expect(screen.queryByText('title text')).toBe(null);

        const trigger = screen.getByRole('button');
        await user.keyboard('[Tab]');
        expect(trigger).toHaveFocus();
        expect(onOpenChange).toHaveBeenCalledTimes(0);

        await user.keyboard('[Enter]');
        expect(screen.queryByText('title text')).not.toBe(null);
        expect(onOpenChange).toHaveBeenCalledTimes(1);
        expect(onOpenChange).toHaveBeenNthCalledWith(1, true, expect.anything());

        await waitFor(() => {
          expect(screen.getByRole('alertdialog')).toHaveFocus();
        });

        await user.keyboard('[Escape]');
        expect(screen.queryByText('title text')).toBe(null);
        expect(onOpenChange).toHaveBeenCalledTimes(2);
        expect(onOpenChange).toHaveBeenNthCalledWith(2, false, expect.anything());

        await waitFor(() => {
          expect(trigger).toHaveFocus();
        });
      });

      it('prevents composite keydowns from escaping', async () => {
        const user = userEvent.setup();
        render(ToolbarButtonUpstreamHost, { scenario: 'alert-dialog-keydown-escape' });

        expect(screen.queryByRole('alertdialog')).toBe(null);

        const trigger = screen.getByRole('button', { name: 'dialog' });
        await user.click(trigger);

        await waitFor(() => {
          expect(screen.queryByRole('alertdialog')).toHaveFocus();
        });

        await user.keyboard('{ArrowRight}');

        expect(screen.getByRole('alertdialog')).toHaveFocus();
        expect(screen.getByRole('button', { name: 'empty', hidden: true })).not.toHaveFocus();
      });
    });

    describe('Popover', () => {
      it('renders a popover trigger', () => {
        render(ToolbarButtonUpstreamHost, { scenario: 'popover-render' });

        expect(screen.getByTestId('trigger')).toBe(screen.getByRole('button'));
        expect(screen.getByRole('button')).toHaveAttribute('aria-haspopup', 'dialog');
      });

      it('handles interactions', async () => {
        const user = userEvent.setup();
        const onOpenChange = vi.fn();

        render(ToolbarButtonUpstreamHost, {
          scenario: 'popover-interact',
          onOpenChange,
        });

        expect(screen.queryByText('Content')).toBe(null);

        const trigger = screen.getByRole('button');
        await user.keyboard('[Tab]');
        expect(trigger).toHaveFocus();
        expect(onOpenChange).toHaveBeenCalledTimes(0);

        await user.keyboard('[Enter]');
        expect(screen.queryByText('Content')).not.toBe(null);
        expect(onOpenChange).toHaveBeenCalledTimes(1);
        expect(onOpenChange).toHaveBeenNthCalledWith(1, true, expect.anything());

        await user.keyboard('[Escape]');
        expect(onOpenChange).toHaveBeenCalledTimes(2);
        expect(onOpenChange).toHaveBeenNthCalledWith(2, false, expect.anything());
        await waitFor(() => {
          expect(trigger).toHaveFocus();
        });
      });

      it('disabled state', async () => {
        const user = userEvent.setup();
        const onOpenChange = vi.fn();

        render(ToolbarButtonUpstreamHost, {
          scenario: 'popover-disabled',
          onOpenChange,
        });

        expect(screen.queryByText('Content')).toBe(null);

        const trigger = screen.getByRole('button');
        expect(trigger).not.toHaveAttribute('disabled');
        expect(trigger).toHaveAttribute('data-disabled');
        expect(trigger).toHaveAttribute('aria-disabled', 'true');

        await user.keyboard('[Tab]');
        expect(trigger).toHaveFocus();
        expect(onOpenChange).toHaveBeenCalledTimes(0);

        await user.keyboard('[Enter]');
        await user.keyboard('[Space]');
        await user.keyboard('[ArrowUp]');
        await user.keyboard('[ArrowDown]');
        expect(onOpenChange).toHaveBeenCalledTimes(0);
      });
    });

    describe('Toggle and ToggleGroup', () => {
      it('renders toggle and toggle group', () => {
        render(ToolbarButtonUpstreamHost, { scenario: 'toggle-render' });

        expect(screen.getAllByRole('button').length).toBe(3);
        screen.getAllByRole('button').forEach((button) => {
          expect(button).toHaveAttribute('aria-pressed');
        });
      });

      it('handles interactions', async () => {
        const user = userEvent.setup();
        const onPressedChange = vi.fn();

        render(ToolbarButtonUpstreamHost, {
          scenario: 'toggle-interact',
          onPressedChange,
        });

        const [button1, button2, button3] = screen.getAllByRole('button');

        [button1, button2, button3].forEach((button) => {
          expect(button).toHaveAttribute('aria-pressed', 'false');
        });
        expect(onPressedChange).toHaveBeenCalledTimes(0);

        await user.keyboard('[Tab]');
        await waitFor(() => {
          expect(button1).toHaveFocus();
        });

        await user.keyboard('[Enter]');
        expect(onPressedChange).toHaveBeenCalledTimes(1);
        expect(button1).toHaveAttribute('aria-pressed', 'true');

        await user.keyboard('[ArrowRight]');
        await waitFor(() => {
          expect(button2).toHaveFocus();
        });

        await user.keyboard('[Space]');
        expect(onPressedChange).toHaveBeenCalledTimes(2);
        expect(button2).toHaveAttribute('aria-pressed', 'true');

        await user.keyboard('[ArrowRight]');
        await waitFor(() => {
          expect(button3).toHaveFocus();
        });

        await user.keyboard('[Enter]');
        expect(onPressedChange).toHaveBeenCalledTimes(3);
        expect(button3).toHaveAttribute('aria-pressed', 'true');
      });

      it('disabled state', async () => {
        const user = userEvent.setup();
        const onPressedChange = vi.fn();

        render(ToolbarButtonUpstreamHost, {
          scenario: 'toggle-disabled',
          onPressedChange,
        });

        const [button1, button2, button3] = screen.getAllByRole('button');

        [button1, button2, button3].forEach((button) => {
          expect(button).toHaveAttribute('aria-pressed', 'false');
          expect(button).not.toHaveAttribute('disabled');
          expect(button).toHaveAttribute('data-disabled');
          expect(button).toHaveAttribute('aria-disabled', 'true');
        });
        expect(onPressedChange).toHaveBeenCalledTimes(0);

        await user.keyboard('[Tab]');
        await waitFor(() => {
          expect(button1).toHaveFocus();
        });
        await user.keyboard('[Enter]');
        await user.keyboard('[Space]');
        expect(onPressedChange).toHaveBeenCalledTimes(0);

        await user.keyboard('[ArrowRight]');
        await waitFor(() => {
          expect(button2).toHaveFocus();
        });
        await user.keyboard('[Enter]');
        await user.keyboard('[Space]');
        expect(onPressedChange).toHaveBeenCalledTimes(0);

        await user.keyboard('[ArrowRight]');
        await waitFor(() => {
          expect(button3).toHaveFocus();
        });
        await user.keyboard('[Enter]');
        await user.keyboard('[Space]');
        expect(onPressedChange).toHaveBeenCalledTimes(0);
      });

      it('navigates and selects direct ToggleGroup > Toggle children', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();

        render(ToolbarButtonUpstreamHost, {
          scenario: 'toggle-direct',
          onValueChange,
        });

        const one = screen.getByTestId('one');
        const two = screen.getByTestId('two');
        const three = screen.getByTestId('three');

        expect(one).toHaveAttribute('aria-pressed', 'true');

        await user.keyboard('[Tab]');
        await waitFor(() => {
          expect(one).toHaveFocus();
        });

        await user.keyboard('[ArrowRight]');
        await waitFor(() => {
          expect(two).toHaveFocus();
        });

        await user.keyboard('[ArrowRight]');
        await waitFor(() => {
          expect(three).toHaveFocus();
        });

        await user.keyboard('[Enter]');
        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(onValueChange.mock.calls[0][0]).toEqual(['three']);
        expect(one).toHaveAttribute('aria-pressed', 'false');
        expect(three).toHaveAttribute('aria-pressed', 'true');
      });

      it('supports multiple selection for direct ToggleGroup > Toggle children', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();

        render(ToolbarButtonUpstreamHost, {
          scenario: 'toggle-direct-multiple',
          onValueChange,
        });

        const one = screen.getByTestId('one');
        const two = screen.getByTestId('two');

        await user.keyboard('[Tab]');
        await waitFor(() => {
          expect(one).toHaveFocus();
        });

        await user.keyboard('[ArrowRight]');
        await waitFor(() => {
          expect(two).toHaveFocus();
        });

        await user.keyboard('[Enter]');
        expect(onValueChange.mock.calls[0][0]).toEqual(['one', 'two']);
        expect(one).toHaveAttribute('aria-pressed', 'true');
        expect(two).toHaveAttribute('aria-pressed', 'true');
      });

      it('supports a controlled ToggleGroup value', async () => {
        const user = userEvent.setup();
        render(ToolbarButtonUpstreamHost, { scenario: 'toggle-direct-controlled' });

        const one = screen.getByTestId('one');
        expect(one).toHaveAttribute('aria-pressed', 'false');

        await user.keyboard('[Tab]');
        await waitFor(() => {
          expect(one).toHaveFocus();
        });

        await user.keyboard('[Enter]');
        expect(one).toHaveAttribute('aria-pressed', 'true');
      });

      it('disables direct ToggleGroup children when Toolbar.Group is disabled', async () => {
        const user = userEvent.setup();
        render(ToolbarButtonUpstreamHost, { scenario: 'toggle-direct-group-disabled' });

        const before = screen.getByTestId('before');
        const one = screen.getByTestId('one');
        const two = screen.getByTestId('two');
        const after = screen.getByTestId('after');

        [one, two].forEach((toggle) => {
          expect(toggle).toBeDisabled();
          expect(toggle).toHaveAttribute('data-disabled');
        });

        await user.keyboard('[Tab]');
        await waitFor(() => {
          expect(before).toHaveFocus();
        });

        await user.keyboard('[ArrowRight]');
        await waitFor(() => {
          expect(after).toHaveFocus();
        });
        expect(one).not.toHaveAttribute('tabindex', '0');
        expect(two).not.toHaveAttribute('tabindex', '0');
      });
    });
  });
});
