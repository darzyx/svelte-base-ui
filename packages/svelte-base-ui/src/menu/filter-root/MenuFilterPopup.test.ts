import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { describe, expect, it } from 'vitest';
import MenuFilterBatchAHost from '../__fixtures__/MenuFilterBatchAHost.svelte';

describe('<Menu.Popup /> filter input focus', () => {
  it('returns focus to the input when the list takes it from the input', async () => {
    render(MenuFilterBatchAHost, { scenario: 'popup-focus' });

    const input = screen.getByRole('searchbox');
    input.focus();
    await tick();
    screen.getByRole('menu').focus();
    await tick();

    expect(input).toHaveFocus();
  });

  it('leaves focus on the list when the input did not have it', async () => {
    render(MenuFilterBatchAHost, { scenario: 'popup-focus' });

    const list = screen.getByRole('menu');
    screen.getByRole('searchbox').blur();
    await tick();
    list.focus();
    await tick();

    expect(list).toHaveFocus();
  });

  it.each([
    ['vertical', 'ltr', 'ArrowLeft'],
    ['vertical', 'rtl', 'ArrowRight'],
    ['horizontal', 'ltr', 'ArrowUp'],
    ['horizontal', 'rtl', 'ArrowUp'],
  ] as const)('returns focus with the %s %s close key', async (orientation, direction, key) => {
    render(MenuFilterBatchAHost, {
      scenario: 'popup-close-key',
      orientation,
      direction,
    });

    const action = screen.getByRole('button', { name: 'Extra action' });
    action.focus();
    await tick();
    expect(action).toHaveFocus();
    await fireEvent.keyDown(action, { key });
    expect(screen.getByRole('searchbox')).toHaveFocus();
  });
});
