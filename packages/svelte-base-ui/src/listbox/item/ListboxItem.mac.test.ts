import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import ListboxItemHost from '../__fixtures__/ListboxItemHost.svelte';

vi.mock('../../utils/platform/index.js', async () => {
  const actual = await vi.importActual<typeof import('../../utils/platform/index.js')>(
    '../../utils/platform/index.js',
  );
  return { platform: { ...actual.platform, os: { ...actual.platform.os, mac: true } } };
});

describe('<Listbox.Item /> on macOS', () => {
  it.each([
    {
      name: 'toggles the focused item on Option+Space reported as a space with opt-in selection',
      multiple: 'opt-in' as const,
      key: ' ',
      expected: [['a', 'b']],
    },
    {
      name: 'toggles the focused item on Option+Space reported as a non-breaking space with opt-in selection',
      multiple: 'opt-in' as const,
      key: '\u00a0',
      expected: [['a', 'b']],
    },
    {
      name: 'toggles the focused item on Option+Space with multiple selection',
      multiple: true as const,
      key: '\u00a0',
      expected: [['a', 'b']],
    },
    {
      name: 'does nothing on Option+Space with single selection',
      multiple: false as const,
      key: '\u00a0',
      expected: [],
    },
  ])('$name', async ({ multiple, key, expected }) => {
    const handleValueChange = vi.fn();

    render(ListboxItemHost, {
      mode: 'macOptions',
      multiple,
      defaultValue: multiple ? ['a'] : 'a',
      onValueChange: handleValueChange,
    });

    const itemB = screen.getByRole('option', { name: 'b' });
    flushSync(() => itemB.focus());

    fireEvent.keyDown(itemB, { key, code: 'Space', altKey: true });
    fireEvent.keyUp(itemB, { key, code: 'Space', altKey: true });
    await Promise.resolve();

    expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual(expected);
  });

  it('toggles the item with Space after Option+Space pressed it during a typeahead search', async () => {
    const handleValueChange = vi.fn();

    render(ListboxItemHost, { mode: 'macTwoItems', onValueChange: handleValueChange });

    flushSync(() => screen.getByRole('option', { name: 'a' }).focus());
    fireEvent.keyDown(screen.getByRole('option', { name: 'a' }), { key: 'b' });
    await Promise.resolve();
    const itemB = screen.getByRole('option', { name: 'b' });
    expect(itemB).toHaveFocus();

    fireEvent.keyDown(itemB, { key: ' ', code: 'Space', altKey: true });
    fireEvent.keyUp(itemB, { key: ' ', code: 'Space', altKey: true });
    expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual([['b']]);

    fireEvent.keyDown(itemB, { key: ' ', code: 'Space' });
    fireEvent.keyUp(itemB, { key: ' ', code: 'Space' });

    expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual([['b'], []]);
  });

  it('toggles the item once while Option+Space is held', async () => {
    const handleValueChange = vi.fn();

    render(ListboxItemHost, { mode: 'macSingleItem', onValueChange: handleValueChange });

    const itemA = screen.getByRole('option', { name: 'a' });
    flushSync(() => itemA.focus());

    await fireEvent.keyDown(itemA, { key: '\u00a0', code: 'Space', altKey: true });
    const repeatHandled = await fireEvent.keyDown(itemA, {
      key: '\u00a0',
      code: 'Space',
      altKey: true,
      repeat: true,
    });

    expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual([['a']]);
    expect(repeatHandled).toBe(false);
  });

  it.each([
    { name: 'a space', key: ' ' },
    { name: 'a non-breaking space', key: '\u00a0' },
  ])(
    'toggles the focused item on Option+Space reported as $name while a typeahead search is in progress',
    async ({ key }) => {
      const handleValueChange = vi.fn();

      render(ListboxItemHost, { mode: 'macTypeahead', onValueChange: handleValueChange });

      flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());
      fireEvent.keyDown(screen.getByRole('option', { name: 'Apple' }), { key: 'b' });
      await Promise.resolve();
      const banana = screen.getByRole('option', { name: 'Banana' });
      expect(banana).toHaveFocus();

      fireEvent.keyDown(banana, { key, code: 'Space', altKey: true });
      fireEvent.keyUp(banana, { key, code: 'Space', altKey: true });
      await Promise.resolve();

      expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual([['banana']]);
    },
  );

  it('ignores Option+Space on a disabled item, so a range still extends from the earlier press', async () => {
    const handleValueChange = vi.fn();

    render(ListboxItemHost, { mode: 'macDisabled', onValueChange: handleValueChange });

    const option = (name: string) => screen.getByRole('option', { name });
    fireEvent.click(option('c'));
    flushSync(() => option('a').focus());
    // The non-breaking space Option+Space types on macOS, which `disabledKeys` doesn't block.
    expect(await fireEvent.keyDown(option('a'), { key: '\u00a0', code: 'Space', altKey: true })).toBe(
      false,
    );
    fireEvent.keyUp(option('a'), { key: '\u00a0', code: 'Space', altKey: true });
    await Promise.resolve();
    fireEvent.click(option('d'), { shiftKey: true });

    expect(handleValueChange.mock.lastCall?.[0]).toEqual(['c', 'd']);
  });

  it('moves focus without changing the selection on Option+arrow keys, then toggles with Option+Space', async () => {
    const handleValueChange = vi.fn();

    render(ListboxItemHost, { mode: 'macOptInActivate', onValueChange: handleValueChange });

    const itemA = screen.getByRole('option', { name: 'a' });
    flushSync(() => itemA.focus());

    fireEvent.keyDown(itemA, { key: 'ArrowDown', altKey: true });
    await Promise.resolve();
    const itemB = screen.getByRole('option', { name: 'b' });
    fireEvent.keyDown(itemB, { key: 'ArrowDown', altKey: true });
    await Promise.resolve();

    const itemC = screen.getByRole('option', { name: 'c' });
    expect(itemC).toHaveAttribute('data-highlighted');
    expect(handleValueChange).not.toHaveBeenCalled();

    fireEvent.keyDown(itemC, { key: '\u00a0', code: 'Space', altKey: true });
    fireEvent.keyUp(itemC, { key: '\u00a0', code: 'Space', altKey: true });
    await Promise.resolve();

    expect(handleValueChange).toHaveBeenCalledTimes(1);
    expect(handleValueChange.mock.calls[0][0]).toEqual(['a', 'c']);
  });

  it('does not use Cmd+arrow keys to move without selecting', async () => {
    const handleValueChange = vi.fn();

    render(ListboxItemHost, { mode: 'macCmdArrow', onValueChange: handleValueChange });

    const itemA = screen.getByRole('option', { name: 'a' });
    flushSync(() => itemA.focus());

    fireEvent.keyDown(itemA, { key: 'ArrowDown', metaKey: true });
    await Promise.resolve();

    expect(itemA).toHaveAttribute('data-highlighted');
    expect(handleValueChange).not.toHaveBeenCalled();
  });
});
