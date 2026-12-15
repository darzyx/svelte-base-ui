import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Select } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import SelectConformanceWrapper from '../__fixtures__/SelectConformanceWrapper.svelte';
import SelectItemHost from '../__fixtures__/SelectItemHost.svelte';

async function flushMicrotasks() {
  await Promise.resolve();
  await Promise.resolve();
}

afterEach(() => {
  cleanup();
});

describe('<Select.Item />', () => {
  describeConformance(Select.Item, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: SelectConformanceWrapper,
    wrapperProps: { mode: 'root-open' },
    componentProps: { value: '' },
    isButtonLike: true,
  }));

  it('treats a null value as an empty selection in multiple mode', async () => {
    const user = userEvent.setup();
    const handleValueChange = vi.fn();

    render(SelectItemHost, { mode: 'null-multiple', onValueChange: handleValueChange });

    await user.click(screen.getByTestId('trigger'));

    const option = await screen.findByRole('option', { name: 'one' });
    expect(option).toHaveAttribute('aria-selected', 'false');

    await user.click(option);

    expect(handleValueChange).toHaveBeenCalledWith(['one'], expect.anything());
  });

  it('keeps the selection while grouped items are reordered and inserted', async () => {
    const user = userEvent.setup();
    render(SelectItemHost, { mode: 'grouped-reorder' });

    await user.click(screen.getByTestId('prepend'));
    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'a' })).not.toBe(null);
    });

    await user.click(screen.getByTestId('reverse'));
    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('data-selected');
    });

    await user.click(screen.getByTestId('reverse'));
    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('data-selected');
    });
  });

  it('should select the item and close popup when clicked', async () => {
    render(SelectItemHost, { mode: 'inline-positioner' });

    const value = screen.getByTestId('value');
    const trigger = screen.getByTestId('trigger');
    const positioner = screen.getByTestId('positioner');

    expect(value.textContent).toBe('');

    fireEvent.click(trigger);
    await flushMicrotasks();

    fireEvent.click(screen.getByText('one'));
    await flushMicrotasks();

    expect(value.textContent).toBe('one');
    expect(positioner).not.toBeVisible();
  });

  it('navigating with keyboard should focus item', async () => {
    const user = userEvent.setup();
    render(SelectItemHost, { mode: 'basic-3' });

    fireEvent.click(screen.getByTestId('trigger'));
    await flushMicrotasks();

    await waitFor(() => {
      expect(screen.getByRole('listbox')).not.toBe(null);
    });
    await waitFor(() => {
      expect(screen.getByText('one')).toHaveFocus();
    });

    await user.keyboard('{ArrowDown}');
    await waitFor(() => {
      expect(screen.getByText('two')).toHaveFocus();
    });

    await user.keyboard('{ArrowDown}');
    await waitFor(() => {
      expect(screen.getByText('three')).toHaveFocus();
    });
  });

  it('should select item when Enter key is pressed', async () => {
    const user = userEvent.setup();
    render(SelectItemHost, { mode: 'basic-2' });

    fireEvent.click(screen.getByTestId('trigger'));
    await flushMicrotasks();

    await waitFor(() => {
      expect(screen.getByText('one')).toHaveFocus();
    });

    await user.keyboard('{ArrowDown}');
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(screen.getByTestId('value').textContent).toBe('two');
    });
  });

  it('should focus disabled items', async () => {
    const user = userEvent.setup();
    render(SelectItemHost, { mode: 'disabled-second' });

    screen.getByTestId('trigger').focus();
    await user.keyboard('{ArrowDown}');

    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'one' })).toHaveFocus();
    });

    await user.keyboard('{ArrowDown}');

    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'two' })).toHaveFocus();
    });
  });

  it('should not select disabled item', async () => {
    const user = userEvent.setup();
    const handleValueChange = vi.fn();
    render(SelectItemHost, { mode: 'disabled-second', onValueChange: handleValueChange });

    await user.click(screen.getByTestId('trigger'));
    await user.click(await screen.findByRole('option', { name: 'two' }));

    expect(handleValueChange).not.toHaveBeenCalled();
    expect(screen.getByTestId('value').textContent).toBe('');
    expect(screen.getByRole('listbox')).toBeVisible();
  });

  it('should not select disabled item when Enter is pressed', async () => {
    const user = userEvent.setup();
    const handleValueChange = vi.fn();
    render(SelectItemHost, { mode: 'disabled-second', onValueChange: handleValueChange });

    screen.getByTestId('trigger').focus();
    await user.keyboard('{ArrowDown}');

    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'one' })).toHaveFocus();
    });

    await user.keyboard('{ArrowDown}');

    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'two' })).toHaveFocus();
    });

    await user.keyboard('{Enter}');

    expect(handleValueChange).not.toHaveBeenCalled();
    expect(screen.getByTestId('value').textContent).toBe('');
  });

  it('inherits the disabled state from the root', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    render(SelectItemHost, { mode: 'root-disabled', onItemClick: handleClick });

    const item = screen.getByRole('option', { name: 'one' });
    expect(item).toHaveAttribute('data-disabled');

    await user.click(item);

    expect(handleClick).not.toHaveBeenCalled();
    expect(screen.getByTestId('value').textContent).toBe('');
  });

  it('should call onClick exactly once for a regular click', async () => {
    const handleClick = vi.fn();
    render(SelectItemHost, { mode: 'click-once', onItemClick: handleClick });

    fireEvent.click(screen.getByTestId('trigger'));
    await flushMicrotasks();

    fireEvent.click(screen.getByRole('option', { name: 'one' }));
    await flushMicrotasks();

    expect(screen.getByTestId('value').textContent).toBe('one');
    expect(handleClick).toHaveBeenCalledOnce();
  });

  it('should select an unhighlighted item with the mouse', async () => {
    render(SelectItemHost, { mode: 'unhighlighted-mouse' });

    const option = screen.getByRole('option', { name: 'two' });
    expect(option).not.toHaveAttribute('data-highlighted');

    fireEvent.pointerDown(option, { pointerType: 'mouse' });
    fireEvent.mouseDown(option);
    fireEvent.mouseUp(option);
    fireEvent.click(option, { detail: 1 });

    await waitFor(() => {
      expect(screen.getByTestId('value').textContent).toBe('two');
    });
  });

  it('should highlight a hovered item and commit it with a mouse click', async () => {
    const onValueChange = vi.fn();
    render(SelectItemHost, { mode: 'hover-and-click', onValueChange });

    const trigger = screen.getByTestId('trigger');

    fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
    fireEvent.mouseDown(trigger);
    fireEvent.pointerUp(trigger, { pointerType: 'mouse' });
    fireEvent.mouseUp(trigger);
    fireEvent.click(trigger);
    await flushMicrotasks();

    await waitFor(() => {
      expect(screen.queryByRole('listbox')).not.toBe(null);
    });

    const option = screen.getByRole('option', { name: 'two' });

    fireEvent.pointerEnter(option, { pointerType: 'mouse' });
    fireEvent.mouseMove(option);

    await waitFor(() => {
      expect(option).toHaveAttribute('data-highlighted');
    });

    fireEvent.pointerDown(option, { pointerType: 'mouse' });
    fireEvent.mouseDown(option);
    fireEvent.pointerUp(option, { pointerType: 'mouse' });
    fireEvent.mouseUp(option);
    fireEvent.click(option);
    await flushMicrotasks();

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('two', expect.anything());
    await waitFor(() => {
      expect(screen.getByTestId('value').textContent).toBe('two');
    });
  });

  it('should ignore an unhighlighted item with a generic virtual click', async () => {
    render(SelectItemHost, { mode: 'unhighlighted-mouse' });

    const option = screen.getByRole('option', { name: 'two' });
    expect(option).not.toHaveAttribute('data-highlighted');

    fireEvent.click(option, { detail: 0 });
    await flushMicrotasks();

    expect(screen.getByTestId('value').textContent).toBe('');
  });

  it('should focus the selected item upon opening the popup', async () => {
    const user = userEvent.setup();
    render(SelectItemHost, { mode: 'basic-3' });

    const trigger = screen.getByTestId('trigger');

    fireEvent.click(trigger);
    await flushMicrotasks();
    await user.click(screen.getByRole('option', { name: 'three' }));
    fireEvent.click(trigger);

    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'three' })).toHaveFocus();
    });
  });

  describe('quick selection', () => {
    beforeEach(() => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('calls onClick once for a click made after the opening delay', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const onClick = vi.fn();
      render(SelectItemHost, { mode: 'quick-click-after-delay', onItemClick: onClick });

      await user.click(screen.getByTestId('trigger'));
      const optionB = await screen.findByRole('option', { name: 'b' });
      await vi.advanceTimersByTimeAsync(500);
      await user.click(optionB);

      await waitFor(() => {
        expect(screen.getByTestId('trigger')).toHaveAttribute('aria-expanded', 'false');
      });
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('should not select an item on quick mouseup when showing a placeholder (no null item)', async () => {
      render(SelectItemHost, { mode: 'quick-placeholder' });

      const trigger = screen.getByTestId('trigger');
      const value = screen.getByTestId('value');
      expect(value.textContent).toBe('Select font');

      fireEvent.mouseDown(trigger);
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBe(null);
      });

      const option = screen.getByRole('option', { name: 'Sans-serif' });
      fireEvent.mouseMove(option);

      await vi.advanceTimersByTimeAsync(250);
      fireEvent.mouseUp(option);

      await waitFor(() => {
        expect(value.textContent).toBe('Select font');
      });
    });

    it('should not select an unselected item within the selected delay when aligned with the trigger', async () => {
      render(SelectItemHost, { mode: 'quick-aligned-selected' });

      const trigger = screen.getByTestId('trigger');
      const value = screen.getByTestId('value');
      expect(value.textContent).toBe('one');

      fireEvent.mouseDown(trigger);
      await waitFor(() => expect(screen.queryByRole('listbox')).not.toBe(null));

      const option = screen.getByRole('option', { name: 'two' });
      await vi.advanceTimersByTimeAsync(250);
      fireEvent.mouseUp(option);

      expect(value.textContent).toBe('one');
    });

    it('should call onClick when selecting via drag-to-select (mousedown on trigger, mouseup on item)', async () => {
      const handleClick = vi.fn();
      render(SelectItemHost, { mode: 'quick-drag-click', onItemClick: handleClick });

      const trigger = screen.getByTestId('trigger');
      fireEvent.mouseDown(trigger);
      await waitFor(() => expect(screen.queryByRole('listbox')).not.toBe(null));

      const option = screen.getByRole('option', { name: 'one' });
      fireEvent.pointerEnter(option, { pointerType: 'mouse' });
      for (let i = 0; i < 4; i += 1) {
        fireEvent.pointerMove(option, {
          pointerType: 'mouse',
          buttons: 1,
          movementY: 2,
        });
      }

      await vi.advanceTimersByTimeAsync(100);
      fireEvent.mouseUp(option);

      await waitFor(() => expect(screen.getByTestId('value').textContent).toBe('one'));
      expect(handleClick).toHaveBeenCalledOnce();
    });

    it('does not fire click handlers on a disabled item during drag-to-select', async () => {
      const handleClick = vi.fn();
      render(SelectItemHost, { mode: 'quick-drag-disabled-click', onItemClick: handleClick });

      const trigger = screen.getByTestId('trigger');
      fireEvent.mouseDown(trigger);
      await waitFor(() => expect(screen.queryByRole('listbox')).not.toBe(null));

      const option = screen.getByRole('option', { name: 'one' });
      fireEvent.pointerEnter(option, { pointerType: 'mouse' });
      for (let i = 0; i < 4; i += 1) {
        fireEvent.pointerMove(option, { pointerType: 'mouse', buttons: 1, movementY: 2 });
      }

      await vi.advanceTimersByTimeAsync(100);
      fireEvent.mouseUp(option);
      await flushMicrotasks();

      expect(handleClick).not.toHaveBeenCalled();
    });

    it('should not select a disabled item via drag-to-select', async () => {
      const handleValueChange = vi.fn();
      render(SelectItemHost, {
        mode: 'quick-drag-disabled-value',
        onValueChange: handleValueChange,
      });

      const trigger = screen.getByTestId('trigger');
      fireEvent.mouseDown(trigger);
      await waitFor(() => expect(screen.queryByRole('listbox')).not.toBe(null));

      const option = screen.getByRole('option', { name: 'one' });
      fireEvent.pointerEnter(option, { pointerType: 'mouse' });
      for (let i = 0; i < 4; i += 1) {
        fireEvent.pointerMove(option, {
          pointerType: 'mouse',
          buttons: 1,
          movementY: 2,
        });
      }

      await vi.advanceTimersByTimeAsync(100);
      fireEvent.mouseUp(option);
      await flushMicrotasks();

      expect(handleValueChange).not.toHaveBeenCalled();
      expect(screen.getByTestId('value').textContent).toBe('Select font');
    });

    it('should not select on mouseup that follows a touch interaction', async () => {
      const handleValueChange = vi.fn();
      render(SelectItemHost, { mode: 'quick-touch-mouseup', onValueChange: handleValueChange });

      const trigger = screen.getByTestId('trigger');
      fireEvent.mouseDown(trigger);
      await waitFor(() => expect(screen.queryByRole('listbox')).not.toBe(null));

      const option = screen.getByRole('option', { name: 'one' });
      fireEvent.pointerEnter(option, { pointerType: 'touch' });

      await vi.advanceTimersByTimeAsync(500);
      fireEvent.mouseUp(option);
      await flushMicrotasks();

      expect(handleValueChange).not.toHaveBeenCalled();
      expect(screen.getByTestId('value').textContent).toBe('Select font');
    });

    it('should accumulate drag-to-select movement across items', async () => {
      render(SelectItemHost, { mode: 'quick-drag-accumulate' });

      const trigger = screen.getByTestId('trigger');
      fireEvent.mouseDown(trigger);
      await waitFor(() => expect(screen.queryByRole('listbox')).not.toBe(null));

      const optionTwo = screen.getByRole('option', { name: 'two' });
      fireEvent.pointerEnter(optionTwo, { pointerType: 'mouse' });
      fireEvent.pointerMove(optionTwo, {
        pointerType: 'mouse',
        buttons: 1,
        movementY: 4,
      });

      const optionThree = screen.getByRole('option', { name: 'three' });
      fireEvent.pointerEnter(optionThree, { pointerType: 'mouse' });
      fireEvent.pointerMove(optionThree, {
        pointerType: 'mouse',
        buttons: 1,
        movementY: 4,
      });

      await vi.advanceTimersByTimeAsync(100);
      fireEvent.mouseUp(optionThree);

      await waitFor(() => expect(screen.getByTestId('value').textContent).toBe('three'));
    });

    it('should select via drag-to-select when hover highlighting is disabled', async () => {
      render(SelectItemHost, { mode: 'quick-drag-no-hover' });

      const trigger = screen.getByTestId('trigger');
      fireEvent.mouseDown(trigger);
      await waitFor(() => expect(screen.queryByRole('listbox')).not.toBe(null));

      const option = screen.getByRole('option', { name: 'two' });
      fireEvent.pointerEnter(option, { pointerType: 'mouse' });
      fireEvent.pointerMove(option, {
        pointerType: 'mouse',
        buttons: 1,
        movementY: 8,
      });

      expect(option).not.toHaveAttribute('data-highlighted');

      await vi.advanceTimersByTimeAsync(500);
      fireEvent.mouseUp(option);

      await waitFor(() => expect(screen.getByTestId('value').textContent).toBe('two'));
    });

    it('should not treat small pointer movement as drag-to-select', async () => {
      render(SelectItemHost, { mode: 'quick-small-move' });

      const trigger = screen.getByTestId('trigger');
      const value = screen.getByTestId('value');
      expect(value.textContent).toBe('one');

      fireEvent.mouseDown(trigger);
      await waitFor(() => expect(screen.queryByRole('listbox')).not.toBe(null));

      const option = screen.getByRole('option', { name: 'two' });
      fireEvent.pointerEnter(option, { pointerType: 'mouse' });
      fireEvent.pointerMove(option, {
        pointerType: 'mouse',
        buttons: 1,
        movementY: 2,
      });

      await vi.advanceTimersByTimeAsync(100);
      fireEvent.mouseUp(option);

      expect(value.textContent).toBe('one');
    });

    it('should allow small pointer movement to select after the opening delay', async () => {
      render(SelectItemHost, { mode: 'quick-small-move' });

      const trigger = screen.getByTestId('trigger');
      fireEvent.mouseDown(trigger);
      await waitFor(() => expect(screen.queryByRole('listbox')).not.toBe(null));

      const option = screen.getByRole('option', { name: 'two' });
      fireEvent.pointerEnter(option, { pointerType: 'mouse' });
      fireEvent.pointerMove(option, {
        pointerType: 'mouse',
        buttons: 1,
        movementY: 2,
      });

      await vi.advanceTimersByTimeAsync(500);
      fireEvent.mouseUp(option);

      await waitFor(() => expect(screen.getByTestId('value').textContent).toBe('two'));
    });

    it('should ignore an opening click that did not start on the item', async () => {
      render(SelectItemHost, { mode: 'quick-opening-click' });

      const trigger = screen.getByTestId('trigger');
      fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
      fireEvent.mouseDown(trigger);
      await waitFor(() => expect(screen.queryByRole('listbox')).not.toBe(null));

      const option = screen.getByRole('option', { name: 'one' });
      fireEvent.mouseUp(option);
      fireEvent.click(option, { detail: 1 });

      expect(screen.getByTestId('value').textContent).toBe('Select font');
    });

    it('should not select item when onClick calls preventBaseUIHandler during drag-to-select', async () => {
      const handleClick = vi.fn((event: any) => event.preventBaseUIHandler());
      render(SelectItemHost, { mode: 'quick-drag-click', onItemClick: handleClick });

      const trigger = screen.getByTestId('trigger');
      fireEvent.mouseDown(trigger);
      await waitFor(() => expect(screen.queryByRole('listbox')).not.toBe(null));

      const option = screen.getByRole('option', { name: 'one' });
      fireEvent.pointerEnter(option, { pointerType: 'mouse' });
      fireEvent.pointerMove(option, {
        pointerType: 'mouse',
        buttons: 1,
        movementY: 8,
      });

      await vi.advanceTimersByTimeAsync(500);
      fireEvent.mouseUp(option);

      expect(handleClick).toHaveBeenCalledOnce();
      expect(screen.getByTestId('value').textContent).toBe('Select font');
      expect(screen.queryByRole('listbox')).not.toBe(null);
    });
  });

  describe('style hooks', () => {
    it('should apply data-highlighted attribute when item is highlighted', async () => {
      const user = userEvent.setup();
      render(SelectItemHost, { mode: 'style-highlighted' });

      fireEvent.click(screen.getByTestId('trigger'));
      await flushMicrotasks();

      expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-highlighted', '');
      expect(screen.getByRole('option', { name: 'b' })).not.toHaveAttribute('data-highlighted');

      await user.keyboard('{ArrowDown}');
      await flushMicrotasks();

      expect(screen.getByRole('option', { name: 'a' })).not.toHaveAttribute('data-highlighted');
      expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('data-highlighted', '');
    });

    it('should apply data-selected attribute when item is selected', async () => {
      render(SelectItemHost, { mode: 'style-selected' });

      fireEvent.click(screen.getByTestId('trigger'));
      await flushMicrotasks();

      fireEvent.click(screen.getByRole('option', { name: 'a' }));
      await flushMicrotasks();

      fireEvent.click(screen.getByTestId('trigger'));
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-selected', '');
      });
      expect(screen.getByRole('option', { name: 'b' })).not.toHaveAttribute('data-selected');
    });
  });
});
