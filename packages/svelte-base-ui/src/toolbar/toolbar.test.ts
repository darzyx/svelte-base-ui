import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Toolbar } from './index.js';
import { Toggle } from '../toggle/index.js';
import { ToggleGroup } from '../toggle-group/index.js';
import { describeConformance } from '../test/describeConformance.js';
import ToolbarTestHost from './__fixtures__/ToolbarTestHost.svelte';

describe('<Toolbar />, <ToggleGroup />, <Toggle />', () => {
  describeConformance(Toolbar.Root, () => ({
    refInstanceof: window.HTMLDivElement,
    renderTag: 'div',
  }));

  describeConformance(Toolbar.Group, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: Toolbar.Root,
    renderTag: 'div',
  }));

  describeConformance(Toolbar.Button, () => ({
    refInstanceof: window.HTMLButtonElement,
    wrapper: Toolbar.Root,
    renderTag: 'button',
    isButtonLike: true,
  }));

  describeConformance(Toolbar.Link, () => ({
    refInstanceof: window.HTMLAnchorElement,
    wrapper: Toolbar.Root,
    renderTag: 'a',
  }));

  describeConformance(Toolbar.Input, () => ({
    refInstanceof: window.HTMLInputElement,
    wrapper: Toolbar.Root,
    renderTag: 'input',
  }));

  describeConformance(Toolbar.Separator, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: Toolbar.Root,
    renderTag: 'div',
  }));

  describeConformance(ToggleGroup, () => ({
    refInstanceof: window.HTMLDivElement,
    renderTag: 'div',
  }));

  describeConformance(Toggle, () => ({
    refInstanceof: window.HTMLButtonElement,
    renderTag: 'button',
    isButtonLike: true,
  }));

  it('roves focus across toolbar buttons, toggles, links, and inputs while skipping non-focusable disabled items', async () => {
    const user = userEvent.setup();
    const { getByTestId } = render(ToolbarTestHost, { mode: 'toolbar' });

    const btn1 = getByTestId('btn-1');
    const btnFocusableDisabled = getByTestId('btn-focusable-disabled');
    const toggleBold = getByTestId('toggle-bold');
    const toggleItalic = getByTestId('toggle-italic');
    const link = getByTestId('link');
    const sep = getByTestId('sep');

    expect(sep).toHaveAttribute('aria-orientation', 'vertical');

    btn1.focus();
    expect(btn1).toHaveFocus();

    // ArrowRight skips btn-skip (disabled & focusableWhenDisabled=false) and lands on btn-focusable-disabled
    await user.keyboard('[ArrowRight]');
    expect(btnFocusableDisabled).toHaveFocus();
    expect(btnFocusableDisabled).toHaveAttribute('aria-disabled', 'true');

    await user.keyboard('[ArrowRight]');
    expect(toggleBold).toHaveFocus();

    await user.keyboard('[ArrowRight]');
    expect(toggleItalic).toHaveFocus();

    await user.keyboard('[ArrowRight]');
    expect(link).toHaveFocus();
  });

  it('supports single and multiple ToggleGroup selection, Home/End navigation, and cancel()', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { getByTestId, unmount } = render(ToolbarTestHost, {
      mode: 'toggle-group',
      multiple: false,
      defaultValue: ['left'],
      onValueChange,
    });

    const left = getByTestId('t-left');
    const center = getByTestId('t-center');
    const right = getByTestId('t-right');

    expect(left).toHaveAttribute('aria-pressed', 'true');
    expect(left).toHaveAttribute('data-pressed', '');

    await fireEvent.click(center);
    expect(onValueChange).toHaveBeenLastCalledWith(['center'], expect.any(Object));
    expect(center).toHaveAttribute('aria-pressed', 'true');
    expect(left).toHaveAttribute('aria-pressed', 'false');

    center.focus();
    await user.keyboard('[End]');
    expect(right).toHaveFocus();
    await user.keyboard('[Home]');
    expect(left).toHaveFocus();
    unmount();

    const r2 = render(ToolbarTestHost, {
      mode: 'toggle-group',
      multiple: true,
      defaultValue: ['left'],
    });
    await fireEvent.click(r2.getByTestId('t-right'));
    expect(r2.getByTestId('t-left')).toHaveAttribute('aria-pressed', 'true');
    expect(r2.getByTestId('t-right')).toHaveAttribute('aria-pressed', 'true');
    r2.unmount();

    const r3 = render(ToolbarTestHost, {
      mode: 'toggle-group',
      onPressedChange: (_pressed: boolean, details: { cancel: () => void }) => details.cancel(),
    });
    await fireEvent.click(r3.getByTestId('t-left'));
    expect(r3.getByTestId('t-left')).toHaveAttribute('aria-pressed', 'false');
  });
});
