import { describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import ListboxBrowserHost from './__fixtures__/ListboxBrowserHost.svelte';
import ListboxClosedShadowHost from './__fixtures__/ListboxClosedShadowHost.svelte';

describe('Listbox (browser)', () => {
  it('highlights the item that receives focus when pressing a group label', async () => {
    const handleItemHighlighted = vi.fn();
    const screen = await render(ListboxBrowserHost, {
      mode: 'groupLabel',
      onItemHighlighted: handleItemHighlighted,
    });

    const apple = screen.getByRole('option', { name: 'Apple' }).element() as HTMLElement;
    const banana = screen.getByRole('option', { name: 'Banana' }).element() as HTMLElement;
    expect(document.activeElement).not.toBe(apple);

    await userEvent.click(screen.getByText('Fruits'));
    flushSync();

    expect(document.activeElement).toBe(apple);
    expect(apple).toHaveAttribute('data-highlighted');
    expect(handleItemHighlighted).toHaveBeenCalledTimes(1);

    apple.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
    );
    flushSync();
    expect(banana).toHaveAttribute('data-highlighted');
  });

  it('skips a scrollable disabled list with Shift+Tab and Tab', async () => {
    const screen = await render(ListboxBrowserHost, { mode: 'scrollableDisabled' });

    const list = screen.getByRole('listbox').element() as HTMLElement;
    expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
    const before = screen.getByRole('textbox', { name: 'Before' }).element() as HTMLElement;
    const after = screen.getByRole('textbox', { name: 'After' }).element() as HTMLElement;
    after.focus();
    expect(document.activeElement).toBe(after);

    await userEvent.tab({ shift: true });
    expect(document.activeElement).toBe(before);
    await userEvent.tab();
    expect(document.activeElement).toBe(after);
  });

  it('scrolls by one item when an arrow key moves past the visible items', async () => {
    const screen = await render(ListboxBrowserHost, { mode: 'scrollArrow' });

    const list = screen.getByRole('listbox').element() as HTMLElement;
    const item0 = screen
      .getByRole('option', { name: 'item 0', exact: true })
      .element() as HTMLElement;
    const item4 = screen
      .getByRole('option', { name: 'item 4', exact: true })
      .element() as HTMLElement;
    const item5 = screen
      .getByRole('option', { name: 'item 5', exact: true })
      .element() as HTMLElement;
    item0.focus();
    flushSync();

    // The first five items fit, so the list stays where it is until the sixth.
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(document.activeElement).toBe(item4);
    expect(list.scrollTop).toBe(0);

    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(item5);
    expect(list.scrollTop).toBe(20);

    await userEvent.keyboard('{ArrowDown}');
    expect(list.scrollTop).toBe(40);
  });

  it('passes focus to the tab stop without scrolling after a press', async () => {
    const screen = await render(ListboxBrowserHost, { mode: 'scrollPress' });

    const list = screen.getByRole('listbox').element() as HTMLElement;
    list.scrollTop = 400;
    expect(list.scrollTop).toBe(400);

    // A press on a gap between items or on a group label focuses the list.
    list.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    list.focus();
    flushSync();

    const item0 = screen
      .getByRole('option', { name: 'item 0', exact: true })
      .element() as HTMLElement;
    expect(document.activeElement).toBe(item0);
    expect(list.scrollTop).toBe(400);
  });

  it('selects a range of items without selecting their text on a Shift+press', async () => {
    const handleValueChange = vi.fn();
    const screen = await render(ListboxBrowserHost, {
      mode: 'textSelection',
      onValueChange: handleValueChange,
    });

    await userEvent.click(screen.getByRole('option', { name: 'Apple' }));
    await userEvent.click(screen.getByRole('option', { name: 'Cherry' }), {
      modifiers: ['Shift'],
    });
    flushSync();

    expect(handleValueChange.mock.lastCall?.[0]).toEqual(['a', 'b', 'c']);
    const cherry = screen.getByRole('option', { name: 'Cherry' }).element() as HTMLElement;
    expect(document.activeElement).toBe(cherry);
    expect(window.getSelection()?.toString()).toBe('');
  });

  it.each([
    { name: 'an earlier item is removed', next: ['b', 'c', 'd'], focused: 'b', down: 'c' },
    { name: 'the focused item is removed', next: ['a', 'c', 'd'], focused: 'c', down: 'd' },
    {
      name: 'the items remount',
      next: ['a', 'b', 'c', 'd'],
      keyPrefix: 'new-',
      focused: 'b',
      down: 'c',
    },
  ])(
    'keeps focus, highlight and keyboard navigation in sync in a closed shadow root when $name',
    async ({ next, keyPrefix, focused, down }) => {
      let shadowCtx: { root: ShadowRoot; container: HTMLDivElement } | undefined;
      const screen = await render(ListboxClosedShadowHost, {
        names: ['a', 'b', 'c', 'd'],
        keyPrefix: '',
        onReady(ctx: { root: ShadowRoot; container: HTMLDivElement }) {
          shadowCtx = ctx;
        },
      });
      flushSync();
      expect(shadowCtx).toBeDefined();
      const { root, container } = shadowCtx!;

      const option = (name: string) => {
        const el = Array.from(container.querySelectorAll<HTMLElement>('[role="option"]')).find(
          (node) => node.textContent?.trim() === name,
        );
        if (!el) {
          throw new Error(`Option "${name}" not found`);
        }
        return el;
      };

      const itemB = option('b');
      itemB.focus();
      flushSync();
      expect(root.activeElement).toBe(itemB);

      await screen.rerender({ names: next, keyPrefix: keyPrefix ?? '' });
      flushSync();

      const current = option(focused);
      expect(root.activeElement).toBe(current);
      expect(current).toHaveAttribute('data-highlighted');
      expect(current.tabIndex).toBe(0);

      await userEvent.keyboard('{ArrowDown}');
      flushSync();
      expect(root.activeElement).toBe(option(down));
    },
  );
});
