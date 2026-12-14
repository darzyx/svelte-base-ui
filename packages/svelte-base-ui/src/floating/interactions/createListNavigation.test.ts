import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import ListNavigationBasicHost from './__fixtures__/ListNavigationBasicHost.svelte';
import ListNavigationVirtualizedGridHost from './__fixtures__/ListNavigationVirtualizedGridHost.svelte';
import ListNavigationGridHost from './__fixtures__/ListNavigationGridHost.svelte';
import ListNavigationEmojiPickerHost from './__fixtures__/ListNavigationEmojiPickerHost.svelte';
import ListNavigationListboxFocusHost from './__fixtures__/ListNavigationListboxFocusHost.svelte';
import ListNavigationNestedMenuHost from './__fixtures__/ListNavigationNestedMenuHost.svelte';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await tick();
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('createListNavigation', () => {
  it('does not add role-dependent aria-orientation', async () => {
    render(ListNavigationBasicHost, { props: { orientation: 'horizontal' } });

    await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowRight' });
    await waitFor(() => {
      expect(screen.getByTestId('item-0')).toHaveFocus();
    });

    expect(screen.getByRole('menu')).not.toHaveAttribute('aria-orientation');
  });

  it('opens on ArrowDown and focuses first item', async () => {
    render(ListNavigationBasicHost);

    await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('item-0')).toHaveFocus();
    });
  });

  it('opens on ArrowUp and focuses last item', async () => {
    render(ListNavigationBasicHost);

    await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowUp' });
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('item-2')).toHaveFocus();
    });
  });

  it('navigates down on ArrowDown', async () => {
    render(ListNavigationBasicHost);

    await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('item-0')).toHaveFocus();
    });

    await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' });
    await waitFor(() => {
      expect(screen.getByTestId('item-1')).toHaveFocus();
    });

    await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' });
    await waitFor(() => {
      expect(screen.getByTestId('item-2')).toHaveFocus();
    });

    // Reached the end of the list.
    await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' });
    await waitFor(() => {
      expect(screen.getByTestId('item-2')).toHaveFocus();
    });
  });

  it('navigates up on ArrowUp', async () => {
    render(ListNavigationBasicHost);

    await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowUp' });
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('item-2')).toHaveFocus();
    });

    await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowUp' });
    await waitFor(() => {
      expect(screen.getByTestId('item-1')).toHaveFocus();
    });

    await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowUp' });
    await waitFor(() => {
      expect(screen.getByTestId('item-0')).toHaveFocus();
    });

    // Reached the end of the list.
    await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowUp' });
    await waitFor(() => {
      expect(screen.getByTestId('item-0')).toHaveFocus();
    });
  });

  it('skips disabled item on initial navigation', async () => {
    render(ListNavigationBasicHost, {
      props: { disableFirstItem: true, loopFocus: true, disabledIndices: [] },
    });

    await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('item-1')).toHaveFocus();
    });

    await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' });
    await waitFor(() => {
      expect(screen.getByTestId('item-2')).toHaveFocus();
    });

    await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowUp' });
    await waitFor(() => {
      expect(screen.getByTestId('item-1')).toHaveFocus();
    });

    await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowUp' });
    await waitFor(() => {
      expect(screen.getByTestId('item-0')).toHaveFocus();
    });
  });

  it('skips items hidden with CSS in navigation', async () => {
    render(ListNavigationBasicHost, {
      props: { hideFirstItem: true, loopFocus: true, disabledIndices: [] },
    });

    await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('item-1')).toHaveFocus();
    });

    await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowUp' });
    await waitFor(() => {
      expect(screen.getByTestId('item-2')).toHaveFocus();
    });
  });

  it('skips visibility:hidden items in navigation', async () => {
    render(ListNavigationBasicHost, {
      props: { firstItemStyle: 'visibility: hidden;', loopFocus: true, disabledIndices: [] },
    });

    await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('item-1')).toHaveFocus();
    });

    await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowUp' });
    await waitFor(() => {
      expect(screen.getByTestId('item-2')).toHaveFocus();
    });
  });

  it('resets indexRef to -1 upon close', async () => {
    const user = userEvent.setup();
    render(ListNavigationBasicHost, { props: { mode: 'autocomplete' } });

    screen.getByTestId('reference').focus();
    await flushMicrotasks();
    await user.keyboard('a');

    expect(screen.getByTestId('floating')).toBeInTheDocument();
    expect(screen.getByTestId('active-index').textContent).toBe('');

    await user.keyboard('{ArrowDown}');
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{ArrowDown}');

    expect(screen.getByTestId('active-index').textContent).toBe('2');

    await user.keyboard('{Escape}');

    expect(screen.getByTestId('active-index').textContent).toBe('');

    await user.keyboard('{Backspace}');
    await user.keyboard('a');

    expect(screen.getByTestId('floating')).toBeInTheDocument();
    expect(screen.getByTestId('active-index').textContent).toBe('');

    await user.keyboard('{ArrowDown}');

    expect(screen.getByTestId('active-index').textContent).toBe('0');
  });

  describe('prop: loopFocus', () => {
    it('ArrowDown looping', async () => {
      render(ListNavigationBasicHost, { props: { loopFocus: true } });

      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });
      expect(screen.getByRole('menu')).toBeInTheDocument();
      await waitFor(() => {
        expect(screen.getByTestId('item-0')).toHaveFocus();
      });

      await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' });
      await waitFor(() => {
        expect(screen.getByTestId('item-1')).toHaveFocus();
      });

      await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' });
      await waitFor(() => {
        expect(screen.getByTestId('item-2')).toHaveFocus();
      });

      // Reached the end of the list and loops.
      await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' });
      await waitFor(() => {
        expect(screen.getByTestId('item-0')).toHaveFocus();
      });
    });

    it('ArrowUp looping', async () => {
      render(ListNavigationBasicHost, { props: { loopFocus: true } });

      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowUp' });
      expect(screen.getByRole('menu')).toBeInTheDocument();
      await waitFor(() => {
        expect(screen.getByTestId('item-2')).toHaveFocus();
      });

      await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowUp' });
      await waitFor(() => {
        expect(screen.getByTestId('item-1')).toHaveFocus();
      });

      await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowUp' });
      await waitFor(() => {
        expect(screen.getByTestId('item-0')).toHaveFocus();
      });

      // Reached the end of the list and loops.
      await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowUp' });
      await waitFor(() => {
        expect(screen.getByTestId('item-2')).toHaveFocus();
      });
    });
  });

  describe('prop: orientation', () => {
    it('navigates down on ArrowRight', async () => {
      render(ListNavigationBasicHost, { props: { orientation: 'horizontal' } });

      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowRight' });
      expect(screen.getByRole('menu')).toBeInTheDocument();
      await waitFor(() => {
        expect(screen.getByTestId('item-0')).toHaveFocus();
      });

      await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowRight' });
      await waitFor(() => {
        expect(screen.getByTestId('item-1')).toHaveFocus();
      });

      await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowRight' });
      await waitFor(() => {
        expect(screen.getByTestId('item-2')).toHaveFocus();
      });

      // Reached the end of the list.
      await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowRight' });
      await waitFor(() => {
        expect(screen.getByTestId('item-2')).toHaveFocus();
      });
    });

    it('navigates up on ArrowLeft', async () => {
      render(ListNavigationBasicHost, { props: { orientation: 'horizontal' } });

      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowLeft' });
      expect(screen.getByRole('menu')).toBeInTheDocument();
      await waitFor(() => {
        expect(screen.getByTestId('item-2')).toHaveFocus();
      });

      await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowLeft' });
      await waitFor(() => {
        expect(screen.getByTestId('item-1')).toHaveFocus();
      });

      await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowLeft' });
      await waitFor(() => {
        expect(screen.getByTestId('item-0')).toHaveFocus();
      });

      // Reached the end of the list.
      await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowLeft' });
      await waitFor(() => {
        expect(screen.getByTestId('item-0')).toHaveFocus();
      });
    });
  });

  describe('prop: rtl', () => {
    it('navigates down on ArrowLeft', async () => {
      render(ListNavigationBasicHost, { props: { rtl: true, orientation: 'horizontal' } });

      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowLeft' });
      expect(screen.getByRole('menu')).toBeInTheDocument();
      await waitFor(() => {
        expect(screen.getByTestId('item-0')).toHaveFocus();
      });

      await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowLeft' });
      await waitFor(() => {
        expect(screen.getByTestId('item-1')).toHaveFocus();
      });

      await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowLeft' });
      await waitFor(() => {
        expect(screen.getByTestId('item-2')).toHaveFocus();
      });

      // Reached the end of the list.
      await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowLeft' });
      await waitFor(() => {
        expect(screen.getByTestId('item-2')).toHaveFocus();
      });
    });

    it('navigates up on ArrowRight', async () => {
      render(ListNavigationBasicHost, { props: { rtl: true, orientation: 'horizontal' } });

      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowRight' });
      expect(screen.getByRole('menu')).toBeInTheDocument();
      await waitFor(() => {
        expect(screen.getByTestId('item-2')).toHaveFocus();
      });

      await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowRight' });
      await waitFor(() => {
        expect(screen.getByTestId('item-1')).toHaveFocus();
      });

      await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowRight' });
      await waitFor(() => {
        expect(screen.getByTestId('item-0')).toHaveFocus();
      });

      // Reached the end of the list.
      await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowRight' });
      await waitFor(() => {
        expect(screen.getByTestId('item-0')).toHaveFocus();
      });
    });
  });

  describe('prop: focusItemOnOpen', () => {
    it('focuses the first item on click when true', async () => {
      render(ListNavigationBasicHost, { props: { focusItemOnOpen: true } });
      await fireEvent.click(screen.getByRole('button'));
      await waitFor(() => {
        expect(screen.getByTestId('item-0')).toHaveFocus();
      });
    });

    it('does not focus the first item on click when false', async () => {
      render(ListNavigationBasicHost, { props: { focusItemOnOpen: false } });
      await fireEvent.click(screen.getByRole('button'));
      await waitFor(() => {
        expect(screen.getByTestId('item-0')).not.toHaveFocus();
      });
    });
  });

  describe('prop: selectedIndex', () => {
    it('scrolls the selected item into view on open', async ({ onTestFinished }) => {
      const requestAnimationFrame = vi
        .spyOn(window, 'requestAnimationFrame')
        .mockImplementation(() => 0);
      const scrollIntoView = vi.fn();
      const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;
      HTMLElement.prototype.scrollIntoView = scrollIntoView;

      onTestFinished(() => {
        requestAnimationFrame.mockRestore();
        HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
      });

      render(ListNavigationBasicHost, { props: { selectedIndex: 0 } });
      await fireEvent.click(screen.getByRole('button'));
      await flushMicrotasks();
      expect(requestAnimationFrame).toHaveBeenCalled();
      requestAnimationFrame.mock.calls.forEach((call) => call[0](0));
      expect(scrollIntoView).toHaveBeenCalled();
    });
  });

  describe('allowEscape + virtual', () => {
    it('when true', async () => {
      render(ListNavigationBasicHost, {
        props: { allowEscape: true, virtual: true, loopFocus: true },
      });
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });
      expect(screen.getByTestId('item-0').getAttribute('aria-selected')).toBe('true');
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowUp' });
      expect(screen.getByTestId('item-0').getAttribute('aria-selected')).toBe('false');
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });
      expect(screen.getByTestId('item-0').getAttribute('aria-selected')).toBe('true');
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });
      expect(screen.getByTestId('item-1').getAttribute('aria-selected')).toBe('true');
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });
      expect(screen.getByTestId('item-2').getAttribute('aria-selected')).toBe('true');
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });
      expect(screen.getByTestId('item-2').getAttribute('aria-selected')).toBe('false');
      await flushMicrotasks();
    });

    it('when false', async () => {
      render(ListNavigationBasicHost, {
        props: { allowEscape: false, virtual: true, loopFocus: true },
      });
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });
      expect(screen.getByTestId('item-0').getAttribute('aria-selected')).toBe('true');
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });
      expect(screen.getByTestId('item-1').getAttribute('aria-selected')).toBe('true');
      await flushMicrotasks();
    });

    it('true - onNavigate is called with `null` when escaped', async () => {
      const spy = vi.fn();
      render(ListNavigationBasicHost, {
        props: { allowEscape: true, virtual: true, loopFocus: true, onNavigate: spy },
      });
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowUp' });
      expect(spy).toHaveBeenCalledTimes(2);
      expect(spy.mock.calls.some((args) => args[0] === null)).toBe(true);
      await flushMicrotasks();
    });

    it('sets aria-activedescendant under virtual focus', async () => {
      render(ListNavigationBasicHost, {
        props: { virtual: true, id: 'list' },
      });
      const button = screen.getByRole('button');
      await fireEvent.keyDown(button, { key: 'ArrowDown' });

      expect(button).toHaveAttribute('aria-activedescendant', 'list-0');
      expect(screen.getByRole('menu')).toHaveAttribute('aria-activedescendant', 'list-0');

      await fireEvent.keyDown(button, { key: 'ArrowDown' });
      expect(button).toHaveAttribute('aria-activedescendant', 'list-1');
    });

    it('omits aria-activedescendant from floating element for typeable combobox reference', async () => {
      render(ListNavigationBasicHost, {
        props: { mode: 'combobox', virtual: true, id: 'combo' },
      });
      const input = screen.getByRole('combobox');
      await fireEvent.keyDown(input, { key: 'ArrowDown' });

      expect(input).toHaveAttribute('aria-activedescendant', 'combo-0');
      expect(screen.getByRole('menu')).not.toHaveAttribute('aria-activedescendant');
    });
  });

  describe('reference focus', () => {
    it('clears ordinary item focus when the open reference receives focus', async () => {
      render(ListNavigationBasicHost);
      const reference = screen.getByRole('button');

      await fireEvent.keyDown(reference, { key: 'ArrowDown' });
      await waitFor(() => {
        expect(screen.getByTestId('item-0')).toHaveFocus();
      });

      reference.focus();
      await flushMicrotasks();

      expect(screen.getByTestId('item-0')).toHaveAttribute('aria-selected', 'false');
    });
  });

  describe('prop: openOnArrowKeyDown', () => {
    it('opens on ArrowDown when true', async () => {
      render(ListNavigationBasicHost, { props: { openOnArrowKeyDown: true } });
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });
      expect(screen.getByRole('menu')).toBeInTheDocument();
      await flushMicrotasks();
    });

    it('opens on ArrowUp when true', async () => {
      render(ListNavigationBasicHost, { props: { openOnArrowKeyDown: true } });
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowUp' });
      expect(screen.getByRole('menu')).toBeInTheDocument();
      await flushMicrotasks();
    });

    it('does not open on ArrowDown when false', async () => {
      render(ListNavigationBasicHost, { props: { openOnArrowKeyDown: false } });
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    it('does not open on ArrowUp when false', async () => {
      render(ListNavigationBasicHost, { props: { openOnArrowKeyDown: false } });
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowUp' });
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
  });

  describe('prop: disabledIndices', () => {
    it('indices are skipped in focus order', async () => {
      render(ListNavigationBasicHost, { props: { disabledIndices: [0] } });
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });
      await waitFor(() => {
        expect(screen.getByTestId('item-1')).toHaveFocus();
      });
      await fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowUp' });
      await waitFor(() => {
        expect(screen.getByTestId('item-1')).toHaveFocus();
      });
    });
  });

  describe('prop: focusItemOnHover', () => {
    it('true - focuses item on hover and syncs the active index', async () => {
      const spy = vi.fn();
      render(ListNavigationBasicHost, { props: { onNavigate: spy } });
      await fireEvent.click(screen.getByRole('button'));
      await fireEvent.mouseMove(screen.getByTestId('item-1'), { movementX: 10, movementY: 10 });
      expect(screen.getByTestId('item-1')).toHaveFocus();
      await fireEvent.pointerLeave(screen.getByTestId('item-1'));
      expect(screen.getByRole('menu')).toHaveFocus();
      expect(spy.mock.calls.some((args) => args[0] === 1)).toBe(true);
      await flushMicrotasks();
    });

    it('true - syncs an item on hover when activeIndex is null but selectedIndex matches', async () => {
      const spy = vi.fn();
      render(ListNavigationBasicHost, {
        props: {
          focusItemOnOpen: false,
          selectedIndex: 1,
          onNavigate: (index: number | null) => spy(index),
        },
      });

      await fireEvent.click(screen.getByRole('button'));
      await fireEvent.mouseMove(screen.getByTestId('item-1'), { movementX: 10, movementY: 10 });

      expect(screen.getByTestId('item-1')).toHaveFocus();
      expect(spy).toHaveBeenCalledWith(1);
      await flushMicrotasks();
    });

    it('false - does not focus item on hover and does not sync the active index', async () => {
      const spy = vi.fn();
      render(ListNavigationBasicHost, {
        props: { onNavigate: spy, focusItemOnOpen: false, focusItemOnHover: false },
      });
      await fireEvent.click(screen.getByRole('button'));
      await fireEvent.mouseMove(screen.getByTestId('item-1'), { movementX: 10, movementY: 10 });
      expect(screen.getByTestId('item-1')).not.toHaveFocus();
      expect(spy).toHaveBeenCalledTimes(0);
      await flushMicrotasks();
    });

    it('clears the active item when the pointer leaves a clipped container while still within the item bounds', async () => {
      const spy = vi.fn();
      render(ListNavigationBasicHost, { props: { onNavigate: spy } });

      await fireEvent.click(screen.getByRole('button'));

      const menu = screen.getByRole('menu');
      const item = screen.getByTestId('item-1');

      menu.style.overflow = 'auto';
      menu.style.maxHeight = '40px';

      vi.spyOn(menu, 'getBoundingClientRect').mockReturnValue({
        x: 0,
        y: 0,
        top: 0,
        right: 100,
        bottom: 40,
        left: 0,
        width: 100,
        height: 40,
        toJSON() {
          return {};
        },
      });

      vi.spyOn(item, 'getBoundingClientRect').mockReturnValue({
        x: 0,
        y: 0,
        top: 0,
        right: 100,
        bottom: 80,
        left: 0,
        width: 100,
        height: 80,
        toJSON() {
          return {};
        },
      });

      await fireEvent.mouseMove(item, { movementX: 10, movementY: 10 });

      await waitFor(() => {
        expect(item).toHaveFocus();
      });

      await fireEvent.pointerLeave(item, {
        clientX: 50,
        clientY: 60,
        pointerType: 'mouse',
        relatedTarget: document.body,
      });

      await waitFor(() => {
        expect(item).toHaveAttribute('aria-selected', 'false');
      });
      expect(spy.mock.calls.at(-1)?.[0]).toBe(null);
    });
  });

  describe('grid navigation', () => {
    it('ArrowDown focuses first item', async () => {
      render(ListNavigationGridHost, { props: { variant: 'grid' } });

      await fireEvent.click(screen.getByRole('button'));
      expect(screen.getByRole('menu')).toBeInTheDocument();
      await fireEvent.keyDown(document, { key: 'ArrowDown' });
      await waitFor(() => {
        expect(screen.getAllByRole('option')[8]).toHaveFocus();
      });
    });

    it('focuses first non-disabled item in grid', async () => {
      render(ListNavigationGridHost, { props: { variant: 'grid' } });
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' });
      await fireEvent.click(screen.getByRole('button'));
      await waitFor(() => {
        expect(screen.getAllByRole('option')[8]).toHaveFocus();
      });
    });

    it('focuses next item using ArrowRight key, skipping disabled items', async () => {
      render(ListNavigationGridHost, { props: { variant: 'grid' } });
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' });
      await fireEvent.click(screen.getByRole('button'));
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowRight' });
      expect(screen.getAllByRole('option')[9]).toHaveFocus();
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowRight' });
      expect(screen.getAllByRole('option')[11]).toHaveFocus();
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowRight' });
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowRight' });
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowRight' });
      expect(screen.getAllByRole('option')[14]).toHaveFocus();
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowRight' });
      expect(screen.getAllByRole('option')[16]).toHaveFocus();
      await flushMicrotasks();
    });

    it('focuses previous item using ArrowLeft key, skipping disabled items', async () => {
      render(ListNavigationGridHost, { props: { variant: 'grid' } });
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' });
      await fireEvent.click(screen.getByRole('button'));

      screen.getAllByRole('option')[47].focus();
      await flushMicrotasks();

      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowLeft' });
      expect(screen.getAllByRole('option')[46]).toHaveFocus();
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowLeft' });
      expect(screen.getAllByRole('option')[44]).toHaveFocus();
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowLeft' });
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowLeft' });
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowLeft' });
      expect(screen.getAllByRole('option')[41]).toHaveFocus();
      await flushMicrotasks();
    });

    it('skips row and remains on same column when pressing ArrowDown', async () => {
      render(ListNavigationGridHost, { props: { variant: 'grid' } });
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' });
      await fireEvent.click(screen.getByRole('button'));
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowDown' });
      expect(screen.getAllByRole('option')[13]).toHaveFocus();
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowDown' });
      expect(screen.getAllByRole('option')[18]).toHaveFocus();
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowDown' });
      expect(screen.getAllByRole('option')[23]).toHaveFocus();
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowDown' });
      expect(screen.getAllByRole('option')[28]).toHaveFocus();
      await flushMicrotasks();
    });

    it('skips row and remains on same column when pressing ArrowUp', async () => {
      render(ListNavigationGridHost, { props: { variant: 'grid' } });
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' });
      await fireEvent.click(screen.getByRole('button'));

      screen.getAllByRole('option')[47].focus();
      await flushMicrotasks();

      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowUp' });
      expect(screen.getAllByRole('option')[42]).toHaveFocus();
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowUp' });
      expect(screen.getAllByRole('option')[37]).toHaveFocus();
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowUp' });
      expect(screen.getAllByRole('option')[32]).toHaveFocus();
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowUp' });
      expect(screen.getAllByRole('option')[27]).toHaveFocus();
      await flushMicrotasks();
    });

    it('loops on the same column with ArrowDown', async () => {
      render(ListNavigationGridHost, { props: { variant: 'grid', loopFocus: true } });
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' });
      await fireEvent.click(screen.getByRole('button'));

      for (let i = 0; i < 8; i += 1) {
        await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowDown' });
      }

      expect(screen.getAllByRole('option')[8]).toHaveFocus();
      await flushMicrotasks();
    });

    it('loops on the same column with ArrowUp', async () => {
      render(ListNavigationGridHost, { props: { variant: 'grid', loopFocus: true } });
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' });
      await fireEvent.click(screen.getByRole('button'));

      screen.getAllByRole('option')[43].focus();
      await flushMicrotasks();

      for (let i = 0; i < 8; i += 1) {
        await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowUp' });
      }

      expect(screen.getAllByRole('option')[43]).toHaveFocus();
      await flushMicrotasks();
    });

    it('does not leave row with "both" orientation while looping', async () => {
      render(ListNavigationGridHost, {
        props: { variant: 'grid', orientation: 'both', loopFocus: true },
      });
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' });
      await fireEvent.click(screen.getByRole('button'));

      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowRight' });
      expect(screen.getAllByRole('option')[9]).toHaveFocus();
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowRight' });
      expect(screen.getAllByRole('option')[8]).toHaveFocus();
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowLeft' });
      expect(screen.getAllByRole('option')[9]).toHaveFocus();
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowLeft' });
      expect(screen.getAllByRole('option')[8]).toHaveFocus();

      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowDown' });
      expect(screen.getAllByRole('option')[13]).toHaveFocus();
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowRight' });
      expect(screen.getAllByRole('option')[14]).toHaveFocus();
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowRight' });
      expect(screen.getAllByRole('option')[11]).toHaveFocus();
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowLeft' });
      expect(screen.getAllByRole('option')[14]).toHaveFocus();
      await flushMicrotasks();
    });

    it('looping works on last row', async () => {
      render(ListNavigationGridHost, {
        props: { variant: 'grid', orientation: 'both', loopFocus: true },
      });
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' });
      await fireEvent.click(screen.getByRole('button'));

      screen.getAllByRole('option')[46].focus();
      await flushMicrotasks();

      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowRight' });
      expect(screen.getAllByRole('option')[47]).toHaveFocus();
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowRight' });
      expect(screen.getAllByRole('option')[46]).toHaveFocus();
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowLeft' });
      expect(screen.getAllByRole('option')[47]).toHaveFocus();
      await fireEvent.keyDown(screen.getByTestId('floating'), { key: 'ArrowLeft' });
      expect(screen.getAllByRole('option')[46]).toHaveFocus();
      await flushMicrotasks();
    });

    it('wraps ArrowUp to the last row in the full list for virtualized rows', async () => {
      const user = userEvent.setup();
      render(ListNavigationVirtualizedGridHost);

      const reference = screen.getByTestId('virtual-grid-reference');
      reference.focus();
      await flushMicrotasks();

      await user.keyboard('{ArrowUp}');

      await waitFor(() => {
        expect(screen.getByTestId('virtual-grid-active-index')).toHaveAttribute(
          'data-active-index',
          '95',
        );
      });
    });

    it('clamps ArrowUp to the last item in a partial last row for virtualized rows', async () => {
      const user = userEvent.setup();
      render(ListNavigationVirtualizedGridHost, {
        props: { totalItems: 98, initialActiveIndex: 4 },
      });

      const reference = screen.getByTestId('virtual-grid-reference');
      reference.focus();
      await flushMicrotasks();

      await user.keyboard('{ArrowUp}');

      await waitFor(() => {
        expect(screen.getByTestId('virtual-grid-active-index')).toHaveAttribute(
          'data-active-index',
          '97',
        );
      });
    });

    it('clamps ArrowDown into a partial last row for virtualized rows', async () => {
      const user = userEvent.setup();
      render(ListNavigationVirtualizedGridHost, {
        props: { totalItems: 98, initialActiveIndex: 93 },
      });

      const reference = screen.getByTestId('virtual-grid-reference');
      reference.focus();
      await flushMicrotasks();

      await user.keyboard('{ArrowDown}');

      await waitFor(() => {
        expect(screen.getByTestId('virtual-grid-active-index')).toHaveAttribute(
          'data-active-index',
          '97',
        );
      });
    });

    it('does not wrap ArrowUp when loopFocus is false for virtualized rows', async () => {
      const user = userEvent.setup();
      render(ListNavigationVirtualizedGridHost, {
        props: { totalItems: 98, initialActiveIndex: 4, loopFocus: false },
      });

      const reference = screen.getByTestId('virtual-grid-reference');
      reference.focus();
      await flushMicrotasks();

      await user.keyboard('{ArrowUp}');

      await waitFor(() => {
        expect(screen.getByTestId('virtual-grid-active-index')).toHaveAttribute(
          'data-active-index',
          '4',
        );
      });
    });

    it('still clamps ArrowDown into a partial last row when loopFocus is false', async () => {
      const user = userEvent.setup();
      render(ListNavigationVirtualizedGridHost, {
        props: { totalItems: 98, initialActiveIndex: 93, loopFocus: false },
      });

      const reference = screen.getByTestId('virtual-grid-reference');
      reference.focus();
      await flushMicrotasks();

      await user.keyboard('{ArrowDown}');

      await waitFor(() => {
        expect(screen.getByTestId('virtual-grid-active-index')).toHaveAttribute(
          'data-active-index',
          '97',
        );
      });
    });

    it('falls back left in a partial last row when the preferred candidate is disabled', async () => {
      const user = userEvent.setup();
      render(ListNavigationVirtualizedGridHost, {
        props: { totalItems: 98, initialActiveIndex: 93, disabledIndices: [97] },
      });

      const reference = screen.getByTestId('virtual-grid-reference');
      reference.focus();
      await flushMicrotasks();

      await user.keyboard('{ArrowDown}');

      await waitFor(() => {
        expect(screen.getByTestId('virtual-grid-active-index')).toHaveAttribute(
          'data-active-index',
          '96',
        );
      });
    });

    it('falls back left when the preferred candidate is hidden', async () => {
      const user = userEvent.setup();
      render(ListNavigationVirtualizedGridHost, {
        props: { initialActiveIndex: 9, hiddenIndices: [14] },
      });

      const reference = screen.getByTestId('virtual-grid-reference');
      reference.focus();
      await flushMicrotasks();

      await user.keyboard('{ArrowDown}');

      await waitFor(() => {
        expect(screen.getByTestId('virtual-grid-active-index')).toHaveAttribute(
          'data-active-index',
          '13',
        );
      });
    });
  });

  describe('grid navigation in a multi-column grid with disabled items', () => {
    it('focuses first non-disabled item in grid', async () => {
      render(ListNavigationGridHost, { props: { variant: 'complex' } });
      await fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' });
      await fireEvent.click(screen.getByRole('button'));
      await waitFor(() => {
        expect(screen.getAllByRole('option')[7]).toHaveFocus();
      });
    });

    describe.each([
      { rtl: false, arrowToStart: 'ArrowLeft', arrowToEnd: 'ArrowRight' },
      { rtl: true, arrowToStart: 'ArrowRight', arrowToEnd: 'ArrowLeft' },
    ])('with rtl $rtl', ({ rtl, arrowToStart, arrowToEnd }) => {
      it(`focuses next item using ${arrowToEnd} key, skipping disabled items`, async () => {
        render(ListNavigationGridHost, { props: { variant: 'complex', rtl } });
        await fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' });
        await fireEvent.click(screen.getByRole('button'));
        await fireEvent.keyDown(screen.getByTestId('floating'), { key: arrowToEnd });
        expect(screen.getAllByRole('option')[8]).toHaveFocus();
        await fireEvent.keyDown(screen.getByTestId('floating'), { key: arrowToEnd });
        expect(screen.getAllByRole('option')[10]).toHaveFocus();
        await fireEvent.keyDown(screen.getByTestId('floating'), { key: arrowToEnd });
        await fireEvent.keyDown(screen.getByTestId('floating'), { key: arrowToEnd });
        await fireEvent.keyDown(screen.getByTestId('floating'), { key: arrowToEnd });
        expect(screen.getAllByRole('option')[13]).toHaveFocus();
        await fireEvent.keyDown(screen.getByTestId('floating'), { key: arrowToEnd });
        expect(screen.getAllByRole('option')[15]).toHaveFocus();
        for (let i = 0; i < 5; i += 1) {
          await fireEvent.keyDown(screen.getByTestId('floating'), { key: arrowToEnd });
        }
        expect(screen.getAllByRole('option')[20]).toHaveFocus();
        for (let i = 0; i < 3; i += 1) {
          await fireEvent.keyDown(screen.getByTestId('floating'), { key: arrowToEnd });
        }
        expect(screen.getAllByRole('option')[24]).toHaveFocus();
        for (let i = 0; i < 10; i += 1) {
          await fireEvent.keyDown(screen.getByTestId('floating'), { key: arrowToEnd });
        }
        expect(screen.getAllByRole('option')[34]).toHaveFocus();
        await fireEvent.keyDown(screen.getByTestId('floating'), { key: arrowToEnd });
        expect(screen.getAllByRole('option')[36]).toHaveFocus();
        await flushMicrotasks();
      });

      it(`focuses previous item using ${arrowToStart} key, skipping disabled items`, async () => {
        render(ListNavigationGridHost, { props: { variant: 'complex', rtl } });
        await fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' });
        await fireEvent.click(screen.getByRole('button'));

        screen.getAllByRole('option')[36].focus();
        await flushMicrotasks();

        await fireEvent.keyDown(screen.getByTestId('floating'), { key: arrowToStart });
        await waitFor(() => {
          expect(screen.getAllByRole('option')[34]).toHaveFocus();
        });
        for (let i = 0; i < 6; i += 1) {
          await fireEvent.keyDown(screen.getByTestId('floating'), { key: arrowToStart });
        }
        await waitFor(() => {
          expect(screen.getAllByRole('option')[28]).toHaveFocus();
        });
        for (let i = 0; i < 7; i += 1) {
          await fireEvent.keyDown(screen.getByTestId('floating'), { key: arrowToStart });
        }
        await waitFor(() => {
          expect(screen.getAllByRole('option')[20]).toHaveFocus();
        });
        for (let i = 0; i < 11; i += 1) {
          await fireEvent.keyDown(screen.getByTestId('floating'), { key: arrowToStart });
        }
        await waitFor(() => {
          expect(screen.getAllByRole('option')[7]).toHaveFocus();
        });
      });

      it('looping works on last row', async () => {
        render(ListNavigationGridHost, {
          props: { variant: 'complex', rtl, orientation: 'both', loopFocus: true },
        });
        await fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' });
        await fireEvent.click(screen.getByRole('button'));

        screen.getAllByRole('option')[36].focus();
        await flushMicrotasks();

        await fireEvent.keyDown(screen.getByTestId('floating'), { key: arrowToEnd });
        expect(screen.getAllByRole('option')[36]).toHaveFocus();
        await flushMicrotasks();
      });
    });
  });

  it('grid navigation with changing list items', async () => {
    const user = userEvent.setup();
    render(ListNavigationEmojiPickerHost);

    await fireEvent.click(screen.getByRole('button'));
    await flushMicrotasks();

    const input = screen.getByRole('textbox');
    const activeIndicator = screen.getByTestId('emoji-picker-active-index');
    await waitFor(() => {
      expect(input).toHaveFocus();
    });

    await user.keyboard('appl');
    const initialActiveIndex = activeIndicator.getAttribute('data-active-index');
    await user.keyboard('{ArrowDown}');

    await waitFor(() => {
      expect(activeIndicator.getAttribute('data-active-index')).not.toBe(initialActiveIndex);
    });

    await user.keyboard('{ArrowDown}');

    await waitFor(() => {
      expect(activeIndicator.getAttribute('data-active-index')).not.toBe(initialActiveIndex);
    });

    expect(activeIndicator.getAttribute('data-active-index')).not.toBeNull();
  });

  it('grid navigation with disabled list items', async () => {
    const user = userEvent.setup();
    const { unmount } = render(ListNavigationEmojiPickerHost);

    await fireEvent.click(screen.getByRole('button'));
    await flushMicrotasks();

    const input = screen.getByRole('textbox');
    const activeIndicator = screen.getByTestId('emoji-picker-active-index');
    await waitFor(() => {
      expect(input).toHaveFocus();
    });

    await user.keyboard('o');
    const initialActiveIndex = activeIndicator.getAttribute('data-active-index');
    await user.keyboard('{ArrowDown}');

    expect(screen.getByLabelText('orange')).not.toHaveAttribute('data-active');
    await waitFor(() => {
      expect(activeIndicator.getAttribute('data-active-index')).not.toBe(initialActiveIndex);
    });

    await user.keyboard('{ArrowDown}');

    await waitFor(() => {
      expect(activeIndicator.getAttribute('data-active-index')).not.toBe(initialActiveIndex);
    });

    expect(activeIndicator.getAttribute('data-active-index')).not.toBeNull();

    unmount();

    render(ListNavigationEmojiPickerHost);

    await fireEvent.click(screen.getByRole('button'));
    await flushMicrotasks();

    const nextInput = screen.getByRole('textbox');
    const nextActiveIndicator = screen.getByTestId('emoji-picker-active-index');
    await waitFor(() => {
      expect(nextInput).toHaveFocus();
    });

    const nextInitialActiveIndex = nextActiveIndicator.getAttribute('data-active-index');
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{ArrowRight}');
    await user.keyboard('{ArrowUp}');

    await waitFor(() => {
      expect(nextActiveIndicator.getAttribute('data-active-index')).not.toBe(
        nextInitialActiveIndex,
      );
    });
    expect(screen.getByLabelText('cherry')).toHaveAttribute('data-active');
  });

  it('selectedIndex changing does not steal focus', async () => {
    const user = userEvent.setup();
    render(ListNavigationListboxFocusHost);

    await waitFor(() => {
      expect(document.activeElement).toHaveRole('option');
    });

    await user.click(screen.getByTestId('reference'));

    await waitFor(() => {
      expect(screen.getByTestId('reference')).toHaveFocus();
    });
  });

  it('focus management in nested lists', async () => {
    const user = userEvent.setup();
    render(ListNavigationNestedMenuHost, { props: { variant: 'nested' } });

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{ArrowRight}');

    expect(screen.getByText('Text')).toHaveFocus();
  });

  it('keyboard navigation in nested menus lists', async () => {
    const user = userEvent.setup();
    render(ListNavigationNestedMenuHost, { props: { variant: 'nested' } });

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    await flushMicrotasks();
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{ArrowRight}'); // opens first submenu
    await flushMicrotasks();

    await user.keyboard('{ArrowDown}');
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{ArrowRight}'); // opens second submenu
    await flushMicrotasks();

    expect(screen.getByText('.png')).toHaveFocus();

    // navigation with grid + orientation = 'horizontal'
    await user.keyboard('{ArrowRight}');
    expect(screen.getByText('.jpg')).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(screen.getByText('.gif')).toHaveFocus();

    await user.keyboard('{ArrowLeft}');
    expect(screen.getByText('.svg')).toHaveFocus();

    await user.keyboard('{ArrowUp}');
    expect(screen.getByText('.png')).toHaveFocus();

    // escape closes the submenu
    await user.keyboard('{Escape}');
    expect(screen.getByText('Image')).toHaveFocus();
  });

  it('keyboard navigation in nested menus with different orientation', async () => {
    const user = userEvent.setup();
    render(ListNavigationNestedMenuHost, { props: { variant: 'horizontal' } });

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    await flushMicrotasks();
    await user.keyboard('{ArrowRight}');
    await user.keyboard('{ArrowRight}');
    await user.keyboard('{ArrowRight}');
    await user.keyboard('{ArrowDown}'); // opens the Copy as submenu
    await flushMicrotasks();

    await user.keyboard('{ArrowRight}');
    await user.keyboard('{ArrowDown}'); // opens the Share submenu
    await flushMicrotasks();

    expect(screen.getByText('Mail')).toHaveFocus();

    await user.keyboard('{ArrowLeft}');
    expect(screen.getByText('Copy as')).toHaveFocus();
  });

  it('Home or End key press is ignored for typeable combobox reference', async () => {
    const user = userEvent.setup();
    render(ListNavigationBasicHost, { props: { mode: 'combobox' } });

    screen.getByRole('combobox').focus();
    await flushMicrotasks();

    await user.keyboard('{ArrowDown}');

    await waitFor(() => {
      expect(screen.getByTestId('item-0')).toHaveFocus();
    });

    await user.keyboard('{End}');

    expect(screen.getByTestId('item-0')).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    await user.keyboard('{Home}');

    await waitFor(() => {
      expect(screen.getByTestId('item-1')).toHaveFocus();
    });
  });
});
