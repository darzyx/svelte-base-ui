import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { Toggle } from './index.js';
import { describeConformance } from '../test/describeConformance.js';

afterEach(() => {
  cleanup();
});

describe('<Toggle />', () => {
  describeConformance(Toggle, () => ({
    refInstanceof: HTMLButtonElement,
    isButtonLike: true,
  }));

  it('toggles aria-pressed and data-pressed on click and supports cancelable onPressedChange', async () => {
    const onPressedChange = vi.fn();
    render(Toggle, { defaultPressed: false, onPressedChange, 'data-testid': 'tog' });

    const btn = screen.getByTestId('tog');
    expect(btn.getAttribute('aria-pressed')).toBe('false');
    expect(btn.hasAttribute('data-pressed')).toBe(false);

    await fireEvent.click(btn);
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    expect(btn.hasAttribute('data-pressed')).toBe(true);
    expect(onPressedChange).toHaveBeenCalledWith(true, expect.anything());
  });
});
