import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { OTPField } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import OTPFieldRegressionHost from './__fixtures__/OTPFieldRegressionHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<OTPField />', () => {
  describeConformance(OTPField.Root, () => ({
    refInstanceof: HTMLDivElement,
  }));

  it('does not override per-slot aria-label with aria-labelledby', () => {
    render(OTPFieldRegressionHost);

    const slot0 = screen.getByTestId('slot-0') as HTMLInputElement;
    const slot1 = screen.getByTestId('slot-1') as HTMLInputElement;

    expect(slot0.getAttribute('aria-labelledby')).toBeTruthy();
    expect(slot1.getAttribute('aria-label')).toBe('Second digit');
    expect(slot1.getAttribute('aria-labelledby')).toBeNull();
  });

  it('advances focus when retyping the same character into an already-filled slot', async () => {
    render(OTPFieldRegressionHost, { defaultValue: '12' });

    const slot0 = screen.getByTestId('slot-0') as HTMLInputElement;
    const slot1 = screen.getByTestId('slot-1') as HTMLInputElement;

    slot0.focus();
    await fireEvent.input(slot0, { target: { value: '1' } });
    expect(document.activeElement).toBe(slot1);
  });

  it('fills slots on paste and fires onValueComplete', async () => {
    const onValueComplete = vi.fn();
    render(OTPFieldRegressionHost, { onValueComplete });

    const slot0 = screen.getByTestId('slot-0') as HTMLInputElement;
    await fireEvent.paste(slot0, {
      clipboardData: { getData: () => '9876' },
    });

    expect((screen.getByTestId('slot-0') as HTMLInputElement).value).toBe('9');
    expect((screen.getByTestId('slot-3') as HTMLInputElement).value).toBe('6');
    expect(onValueComplete).toHaveBeenCalledWith('9876', expect.anything());
  });
});
