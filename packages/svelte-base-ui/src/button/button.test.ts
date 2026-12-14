import { describe, expect, it, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Button } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import ButtonTestHost from './__fixtures__/ButtonTestHost.svelte';

describe('<Button />', () => {
  describeConformance(Button, () => ({
    refInstanceof: window.HTMLButtonElement,
    renderTag: 'button',
    isButtonLike: true,
  }));

  it('renders native button with type="button" and handles click', async () => {
    const onclick = vi.fn();
    const { getByRole } = render(ButtonTestHost, { onclick });
    const btn = getByRole('button');
    expect(btn).toHaveAttribute('type', 'button');
    await fireEvent.click(btn);
    expect(onclick).toHaveBeenCalledTimes(1);
  });

  it('blocks interaction when disabled, and supports focusableWhenDisabled', async () => {
    const onclick = vi.fn();
    const { getByRole, unmount } = render(ButtonTestHost, { disabled: true, onclick });
    const btn = getByRole('button');
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('data-disabled', '');
    await fireEvent.click(btn);
    expect(onclick).not.toHaveBeenCalled();
    unmount();

    const r2 = render(ButtonTestHost, {
      disabled: true,
      focusableWhenDisabled: true,
      onclick,
    });
    const btn2 = r2.getByRole('button');
    expect(btn2).not.toHaveAttribute('disabled');
    expect(btn2).toHaveAttribute('aria-disabled', 'true');
    expect(btn2).toHaveAttribute('tabindex', '0');
    await fireEvent.click(btn2);
    expect(onclick).not.toHaveBeenCalled();
  });

  it('activates non-native button (span) with Enter and Space', async () => {
    const user = userEvent.setup();
    const onclick = vi.fn();
    const { getByRole } = render(ButtonTestHost, { asSpan: true, onclick });
    const btn = getByRole('button');
    expect(btn.tagName).toBe('SPAN');
    expect(btn).toHaveAttribute('tabindex', '0');

    await user.tab();
    expect(btn).toHaveFocus();

    await user.keyboard('[Enter]');
    expect(onclick).toHaveBeenCalledTimes(1);

    await user.keyboard('[Space]');
    expect(onclick).toHaveBeenCalledTimes(2);
  });
});
