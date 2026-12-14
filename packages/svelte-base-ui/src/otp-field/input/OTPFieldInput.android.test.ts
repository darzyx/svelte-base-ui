import { describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { fireEvent, render, screen } from '@testing-library/svelte';
import OTPFieldInputUpstreamHost from './__fixtures__/OTPFieldInputUpstreamHost.svelte';

vi.mock('../../utils/platform/index.js', async () => {
  const actual = await vi.importActual<typeof import('../../utils/platform/index.js')>(
    '../../utils/platform/index.js',
  );

  return {
    ...actual,
    platform: {
      ...actual.platform,
      os: { ...actual.platform.os, android: true },
    },
  };
});

describe('<OTPField.Input /> Android', () => {
  it('commits each change during an IME composition', async () => {
    const onValueChange = vi.fn();

    render(OTPFieldInputUpstreamHost, { scenario: 'android-3', onValueChange });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[0]!.focus();
    flushSync();

    await fireEvent.compositionStart(inputs[0]!);
    await fireEvent.change(inputs[0]!, { target: { value: 'a' } });

    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenLastCalledWith('a', expect.anything());
    expect(document.activeElement).toBe(inputs[1]);

    await fireEvent.compositionEnd(inputs[0]!);

    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(inputs.map((input) => input.value)).toEqual(['a', '', '']);
  });
});
