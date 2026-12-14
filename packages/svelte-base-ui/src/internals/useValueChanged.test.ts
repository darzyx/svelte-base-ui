import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/svelte';
import ValueChangedHost from './__fixtures__/ValueChangedHost.svelte';

describe('useValueChanged', () => {
  afterEach(() => {
    cleanup();
  });

  it('retains -0 as the previous value without treating it as a change from 0', async () => {
    const onChange = vi.fn();

    const { rerender } = render(ValueChangedHost, { props: { value: 0, onChange } });

    await rerender({ value: -0, onChange });
    expect(onChange).not.toHaveBeenCalled();

    await rerender({ value: 1, onChange });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(Object.is(onChange.mock.calls[0]?.[0], -0)).toBe(true);
  });
});
