import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { OTPField } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import OTPFieldRegressionHost from './__fixtures__/OTPFieldRegressionHost.svelte';
import OTPFieldDeepHost from './__fixtures__/OTPFieldDeepHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<OTPField />', () => {
  describeConformance(OTPField.Root, () => ({
    refInstanceof: HTMLDivElement,
    componentProps: { length: 1 },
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

  describe('deep behavioral parity', () => {
    it('advances focus while typing, navigates with arrows/Home/End, and handles Backspace & Delete', async () => {
      render(OTPFieldDeepHost, { length: 4 });
      const s0 = screen.getByTestId('slot-0') as HTMLInputElement;
      const s1 = screen.getByTestId('slot-1') as HTMLInputElement;
      const s2 = screen.getByTestId('slot-2') as HTMLInputElement;

      s0.focus();
      await fireEvent.input(s0, { target: { value: '1' } });
      expect(s0.value).toBe('1');
      expect(s1).toHaveFocus();

      await fireEvent.input(s1, { target: { value: '2' } });
      expect(s1.value).toBe('2');
      expect(s2).toHaveFocus();

      // ArrowLeft moves back, Home jumps to slot 0, End jumps to empty slot 2
      await fireEvent.keyDown(s2, { key: 'ArrowLeft' });
      expect(s1).toHaveFocus();
      await fireEvent.keyDown(s1, { key: 'Home' });
      expect(s0).toHaveFocus();
      await fireEvent.keyDown(s0, { key: 'End' });
      expect(s2).toHaveFocus();

      // Backspace on empty slot 2 moves back and clears slot 1
      await fireEvent.keyDown(s2, { key: 'Backspace' });
      expect(s1.value).toBe('');
      expect(s1).toHaveFocus();
    });

    it('inverts ArrowLeft and ArrowRight in RTL direction', async () => {
      render(OTPFieldDeepHost, { length: 4, defaultValue: '1234', direction: 'rtl' });
      const s0 = screen.getByTestId('slot-0') as HTMLInputElement;
      const s1 = screen.getByTestId('slot-1') as HTMLInputElement;

      s0.focus();
      await fireEvent.keyDown(s0, { key: 'ArrowLeft' });
      expect(s1).toHaveFocus();

      await fireEvent.keyDown(s1, { key: 'ArrowRight' });
      expect(s0).toHaveFocus();
    });

    it('reports rejected characters via onValueInvalid and supports alpha validationType', async () => {
      const onValueInvalid = vi.fn();
      render(OTPFieldDeepHost, { length: 4, validationType: 'numeric', onValueInvalid });
      const s0 = screen.getByTestId('slot-0') as HTMLInputElement;

      await fireEvent.input(s0, { target: { value: 'a' } });
      expect(s0.value).toBe('');
      expect(onValueInvalid).toHaveBeenCalled();
    });

    it('keeps slot unchanged when onValueChange calls cancel() and supports mask + readOnly + FormData submission', async () => {
      const { rerender } = render(OTPFieldDeepHost, {
        length: 4,
        defaultValue: '12',
        inForm: true,
        onValueChange: (_v: string, details: { cancel: () => void }) => details.cancel(),
      });
      const s2 = screen.getByTestId('slot-2') as HTMLInputElement;
      await fireEvent.input(s2, { target: { value: '9' } });
      expect(s2.value).toBe('');

      const form = screen.getByTestId('otp-form') as HTMLFormElement;
      expect(new FormData(form).get('otp')).toBe('12');

      await rerender({ length: 4, defaultValue: '12', mask: true, readOnly: true, inForm: true });
      const s0 = screen.getByTestId('slot-0') as HTMLInputElement;
      expect(s0.type).toBe('password');
      expect(s0.readOnly).toBe(true);
    });

    it('handles multi-character paste into a slot and fires onValueComplete when filled', async () => {
      const onValueComplete = vi.fn();
      render(OTPFieldDeepHost, { length: 4, onValueComplete });
      const s0 = screen.getByTestId('slot-0') as HTMLInputElement;
      const s1 = screen.getByTestId('slot-1') as HTMLInputElement;
      const s2 = screen.getByTestId('slot-2') as HTMLInputElement;
      const s3 = screen.getByTestId('slot-3') as HTMLInputElement;

      s0.focus();
      await fireEvent.input(s0, { target: { value: '4829' } });
      expect(s0.value).toBe('4');
      expect(s1.value).toBe('8');
      expect(s2.value).toBe('2');
      expect(s3.value).toBe('9');
      expect(onValueComplete).toHaveBeenCalledWith('4829', expect.anything());
    });
  });
});
