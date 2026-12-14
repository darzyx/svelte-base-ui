import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { ToggleGroup } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import ToggleGroupTestHost from './__fixtures__/ToggleGroupTestHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<ToggleGroup />', () => {
  describeConformance(ToggleGroup, () => ({
    refInstanceof: HTMLDivElement,
  }));

  it('switches single pressed item and supports multiple mode', async () => {
    const onValueChange = vi.fn();
    render(ToggleGroupTestHost, { multiple: false, onValueChange });

    const left = screen.getByTestId('t-left');
    const center = screen.getByTestId('t-center');

    expect(left.getAttribute('aria-pressed')).toBe('true');
    expect(center.getAttribute('aria-pressed')).toBe('false');

    await fireEvent.click(center);
    expect(left.getAttribute('aria-pressed')).toBe('false');
    expect(center.getAttribute('aria-pressed')).toBe('true');
    expect(onValueChange).toHaveBeenCalledWith(['center'], expect.anything());
  });

  it('retains multiple pressed items when multiple=true', async () => {
    render(ToggleGroupTestHost, { multiple: true, defaultValue: ['left'] });

    const left = screen.getByTestId('t-left');
    const right = screen.getByTestId('t-right');

    await fireEvent.click(right);
    expect(left.getAttribute('aria-pressed')).toBe('true');
    expect(right.getAttribute('aria-pressed')).toBe('true');
  });

  it('supports keyboard roving focus across orientation, RTL, disabled skipping, and loopFocus=false', async () => {
    const { unmount } = render(ToggleGroupTestHost, {
      disableCenter: true,
      loopFocus: false,
    });
    const left = screen.getByTestId('t-left');
    const right = screen.getByTestId('t-right');

    left.focus();
    await fireEvent.keyDown(left, { key: 'ArrowRight' });
    expect(right).toHaveFocus();

    // loopFocus=false stops at right end
    await fireEvent.keyDown(right, { key: 'ArrowRight' });
    expect(right).toHaveFocus();
    unmount();

    // Vertical orientation uses ArrowDown/ArrowUp
    const v = render(ToggleGroupTestHost, { orientation: 'vertical' });
    const vLeft = screen.getByTestId('t-left');
    const vCenter = screen.getByTestId('t-center');
    vLeft.focus();
    await fireEvent.keyDown(vLeft, { key: 'ArrowDown' });
    expect(vCenter).toHaveFocus();
    v.unmount();

    // RTL horizontal uses ArrowLeft to move forward
    render(ToggleGroupTestHost, { direction: 'rtl' });
    const rLeft = screen.getByTestId('t-left');
    const rCenter = screen.getByTestId('t-center');
    rLeft.focus();
    await fireEvent.keyDown(rLeft, { key: 'ArrowLeft' });
    expect(rCenter).toHaveFocus();
  });

  it('allows deselecting active item in single mode, respects cancel(), and disables all items when group disabled=true', async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(ToggleGroupTestHost, {
      defaultValue: ['left'],
      onValueChange,
    });
    const left = screen.getByTestId('t-left');
    await fireEvent.click(left);
    expect(left.getAttribute('aria-pressed')).toBe('false');
    expect(onValueChange).toHaveBeenLastCalledWith([], expect.anything());

    await rerender({
      defaultValue: ['left'],
      onValueChange: (_v: readonly string[], details: { cancel: () => void }) => details.cancel(),
    });
    await fireEvent.click(screen.getByTestId('t-center'));
    expect(screen.getByTestId('t-center').getAttribute('aria-pressed')).toBe('false');

    await rerender({ defaultValue: ['left'], disabled: true });
    expect(screen.getByTestId('tg')).toHaveAttribute('data-disabled', '');
    expect(screen.getByTestId('t-left')).toBeDisabled();
    expect(screen.getByTestId('t-right')).toBeDisabled();
  });
});
