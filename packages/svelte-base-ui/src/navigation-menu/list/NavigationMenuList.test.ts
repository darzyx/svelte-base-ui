import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { NavigationMenu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import NavMenuWrapper from '../__fixtures__/NavMenuWrapper.svelte';
import NavMenuPartsHost from '../__fixtures__/NavMenuPartsHost.svelte';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await tick();
}

describe('<NavigationMenu.List />', () => {
  describeConformance(NavigationMenu.List, () => ({
    refInstanceof: window.HTMLUListElement,
    wrapper: NavMenuWrapper,
    wrapperProps: { mode: 'root' },
  }));

  it('throws a descriptive error when rendered outside <NavigationMenu.Root>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(NavMenuPartsHost, { scenario: 'list-missing-root' })).toThrow(
        'Base UI: NavigationMenuRootContext is missing. Navigation Menu parts must be placed within <NavigationMenu.Root>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('stops vertical navigation keys from escaping the list', async () => {
    const handleKeyDown = vi.fn();
    render(NavMenuPartsHost, { scenario: 'list-vertical-keys', onKeyDown: handleKeyDown });

    const trigger = screen.getByRole('button', { name: 'Item' });
    trigger.focus();
    await fireEvent.keyDown(trigger, { key: 'ArrowUp' });
    await fireEvent.keyDown(trigger, { key: 'ArrowDown' });

    expect(handleKeyDown).toHaveBeenCalledTimes(0);

    await fireEvent.keyDown(trigger, { key: 'PageDown' });

    expect(handleKeyDown).toHaveBeenCalledTimes(1);
  });

  describe('item removal', () => {
    it('navigates from the focused trigger after an earlier item is removed', async () => {
      const { rerender } = render(NavMenuPartsHost, {
        scenario: 'list-item-removal',
        showFirst: true,
      });

      const first = screen.getByTestId('first');
      first.focus();
      await tick();

      await fireEvent.keyDown(first, { key: 'ArrowRight' });
      await flushMicrotasks();

      const middle = screen.getByTestId('middle');
      await fireEvent.keyDown(middle, { key: 'ArrowRight' });
      await flushMicrotasks();

      const last = screen.getByTestId('last');
      expect(last).toHaveFocus();

      await rerender({ scenario: 'list-item-removal', showFirst: false });

      await fireEvent.keyDown(last, { key: 'ArrowLeft' });
      await flushMicrotasks();

      expect(middle).toHaveFocus();
    });
  });
});
