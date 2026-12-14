import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Radio } from './index.js';
import { RadioGroup } from '../radio-group/index.js';
import { describeConformance } from '../test/describeConformance.js';
import RadioTestHost from './__fixtures__/RadioTestHost.svelte';

describe('<Radio /> & <RadioGroup />', () => {
  describeConformance(RadioGroup, () => ({
    refInstanceof: window.HTMLDivElement,
    renderTag: 'div',
  }));

  describeConformance(Radio.Root, () => ({
    refInstanceof: window.HTMLSpanElement,
    wrapper: RadioGroup,
    componentProps: { value: 'a' },
    renderTag: 'span',
  }));

  describeConformance(Radio.Indicator, () => ({
    refInstanceof: window.HTMLSpanElement,
    wrapper: Radio.Root,
    wrapperProps: { value: '' },
    renderTag: 'span',
  }));

  it('selects radios on click and updates indicators and form values', async () => {
    const onValueChange = vi.fn();
    const onFormSubmit = vi.fn();
    const { getByTestId, queryByTestId, getByRole } = render(RadioTestHost, {
      defaultValue: 'apple',
      onValueChange,
      onFormSubmit,
    });

    const apple = getByTestId('radio-apple');
    const banana = getByTestId('radio-banana');
    const cherry = getByTestId('radio-cherry');

    expect(apple).toHaveAttribute('aria-checked', 'true');
    expect(queryByTestId('ind-apple')).not.toBeNull();
    expect(queryByTestId('ind-cherry')).toBeNull();

    // Disabled radio ignores click
    await fireEvent.click(banana);
    expect(onValueChange).not.toHaveBeenCalled();

    // Enabled radio updates selection
    await fireEvent.click(cherry);
    expect(onValueChange).toHaveBeenCalledWith('cherry', expect.any(Object));
    expect(cherry).toHaveAttribute('aria-checked', 'true');
    expect(apple).toHaveAttribute('aria-checked', 'false');
    expect(queryByTestId('ind-cherry')).not.toBeNull();

    await fireEvent.click(getByRole('button', { name: 'Submit' }));
    expect(onFormSubmit).toHaveBeenCalledWith({ fruit: 'cherry' }, expect.any(Object));
  });

  it('navigates enabled radios with arrow keys and auto-selects on arrow focus', async () => {
    const user = userEvent.setup();
    const { getByTestId } = render(RadioTestHost, { defaultValue: 'apple' });

    const apple = getByTestId('radio-apple');
    const cherry = getByTestId('radio-cherry');

    apple.focus();
    expect(apple).toHaveFocus();

    // Skips disabled 'banana' and selects 'cherry'
    await user.keyboard('[ArrowDown]');
    expect(cherry).toHaveFocus();
    expect(cherry).toHaveAttribute('aria-checked', 'true');
    expect(apple).toHaveAttribute('aria-checked', 'false');
  });

  it('respects eventDetails.cancel() and readOnly', async () => {
    const { getByTestId, unmount } = render(RadioTestHost, {
      defaultValue: 'apple',
      onValueChange: (_v: string, details: { cancel: () => void }) => details.cancel(),
    });

    await fireEvent.click(getByTestId('radio-cherry'));
    expect(getByTestId('radio-apple')).toHaveAttribute('aria-checked', 'true');
    expect(getByTestId('radio-cherry')).toHaveAttribute('aria-checked', 'false');
    unmount();

    const r2 = render(RadioTestHost, {
      defaultValue: 'apple',
      readOnly: true,
    });
    await fireEvent.click(r2.getByTestId('radio-cherry'));
    expect(r2.getByTestId('radio-apple')).toHaveAttribute('aria-checked', 'true');
  });
});
