import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { Input } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import InputTestHost from './__fixtures__/InputTestHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<Input />', () => {
  describeConformance(Input, () => ({
    refInstanceof: HTMLInputElement,
  }));

  it('tracks filled, dirty, focused, and touched data attributes inside Field and supports cancelable onValueChange', async () => {
    const onValueChange = vi.fn();
    render(InputTestHost, { defaultValue: '', onValueChange });

    const inp = screen.getByTestId('inp') as HTMLInputElement;
    expect(inp.hasAttribute('data-filled')).toBe(false);
    expect(inp.hasAttribute('data-dirty')).toBe(false);

    await fireEvent.focus(inp);
    expect(inp.hasAttribute('data-focused')).toBe(true);

    await fireEvent.input(inp, { target: { value: 'hello' } });
    expect(onValueChange).toHaveBeenCalledWith('hello', expect.anything());
    expect(inp.hasAttribute('data-filled')).toBe(true);
    expect(inp.hasAttribute('data-dirty')).toBe(true);

    await fireEvent.blur(inp);
    expect(inp.hasAttribute('data-focused')).toBe(false);
    expect(inp.hasAttribute('data-touched')).toBe(true);
  });

  it('restores DOM value when onValueChange cancels the update', async () => {
    const onValueChange = vi.fn((_val: string, details: { cancel: () => void }) => {
      details.cancel();
    });
    render(Input, { defaultValue: 'locked', onValueChange, 'data-testid': 'inp' });

    const inp = screen.getByTestId('inp') as HTMLInputElement;
    await fireEvent.input(inp, { target: { value: 'changed' } });
    expect(inp.value).toBe('locked');
  });
});
