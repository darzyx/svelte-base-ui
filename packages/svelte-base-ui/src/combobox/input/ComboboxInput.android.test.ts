import { expect, vi, describe, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import InputHost from './__fixtures__/InputHost.svelte';

vi.mock('../../utils/platform/index.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/platform/index.js')>();
  return {
    ...actual,
    platform: {
      ...actual.platform,
      os: {
        ...actual.platform.os,
        android: true,
      },
    },
  };
});

describe('<Combobox.Input /> on Android', () => {
  it('propagates changes during Android composition', () => {
    const onInputValueChange = vi.fn();
    render(InputHost, { onInputValueChange });

    const input = screen.getByRole('combobox');
    fireEvent.compositionStart(input);
    fireEvent.change(input, { target: { value: 'a' } });

    expect(onInputValueChange).toHaveBeenCalledWith('a', expect.anything());
  });
});
