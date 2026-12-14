import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import type { FieldValidityState } from '../index.js';
import FieldValidityHost from './__fixtures__/FieldValidityHost.svelte';

describe('<Field.Validity />', () => {
  it.each([{ validationMode: 'onBlur' as const }, { validationMode: 'onSubmit' as const }])(
    'surfaces valueMissing immediately after a stale custom error in $validationMode mode',
    async ({ validationMode }) => {
      const handleValidity = vi.fn((_state: FieldValidityState) => {});
      const validate = vi.fn((_value: unknown) => 'custom error');

      render(FieldValidityHost, {
        scenario: 'stale-custom-value-missing',
        validationMode,
        validate,
        onValidity: handleValidity,
      });

      const input = screen.getByRole('textbox') as HTMLInputElement;
      const establishInvalidState = async () => {
        if (validationMode === 'onBlur') {
          await fireEvent.blur(input);
        } else {
          await fireEvent.click(screen.getByText('submit'));
        }
      };

      await fireEvent.focus(input);
      await fireEvent.input(input, { target: { value: 'invalid' } });
      await establishInvalidState();

      expect(handleValidity.mock.lastCall?.[0].value).toBe('invalid');
      expect(handleValidity.mock.lastCall?.[0].validity.customError).toBe(true);
      expect(handleValidity.mock.lastCall?.[0].validity.valueMissing).toBe(false);
      expect(validate).toHaveBeenCalledTimes(1);

      await fireEvent.focus(input);
      await fireEvent.input(input, { target: { value: '' } });

      expect(handleValidity.mock.lastCall?.[0].value).toBe('');
      expect(handleValidity.mock.lastCall?.[0].validity.customError).toBe(
        validationMode === 'onSubmit',
      );
      expect(handleValidity.mock.lastCall?.[0].validity.valueMissing).toBe(true);
      expect(screen.getByText('Required')).toBeVisible();
      expect(validate).toHaveBeenCalledTimes(validationMode === 'onBlur' ? 1 : 2);

      if (validationMode === 'onBlur') {
        await fireEvent.blur(input);
      } else {
        await fireEvent.click(screen.getByText('submit'));
      }

      expect(handleValidity.mock.lastCall?.[0].value).toBe('');
      expect(handleValidity.mock.lastCall?.[0].validity.customError).toBe(
        validationMode === 'onSubmit',
      );
      expect(handleValidity.mock.lastCall?.[0].validity.valueMissing).toBe(true);
      expect(screen.getByText('Required')).toBeVisible();
    },
  );

  describe('validationMode=onSubmit', () => {
    it('should pass validity data', async () => {
      const handleValidity = vi.fn((_state: FieldValidityState) => {});

      render(FieldValidityHost, {
        scenario: 'on-submit',
        onValidity: handleValidity,
      });

      const input = screen.getByRole('textbox') as HTMLInputElement;

      expect(handleValidity.mock.lastCall?.[0].validity.valid).toBe(null);

      await fireEvent.click(screen.getByText('submit'));

      expect(handleValidity.mock.lastCall?.[0].validity.valid).toBe(false);
      expect(handleValidity.mock.lastCall?.[0].validity.valueMissing).toBe(true);
      expect(handleValidity.mock.lastCall?.[0]).toHaveProperty('transitionStatus');

      await fireEvent.focus(input);
      await fireEvent.input(input, { target: { value: 'test' } });

      expect(handleValidity.mock.lastCall?.[0].value).toBe('test');
      expect(handleValidity.mock.lastCall?.[0].validity.valid).toBe(true);
      expect(handleValidity.mock.lastCall?.[0].validity.valueMissing).toBe(false);
    });
  });

  describe('validationMode=onBlur', () => {
    it('should pass validity data', async () => {
      const handleValidity = vi.fn((_state: FieldValidityState) => {});

      render(FieldValidityHost, {
        scenario: 'on-blur',
        onValidity: handleValidity,
      });

      const input = screen.getByRole('textbox') as HTMLInputElement;

      expect(handleValidity.mock.lastCall?.[0].validity.valid).toBe(null);

      await fireEvent.focus(input);
      await fireEvent.input(input, { target: { value: 'test' } });
      await fireEvent.blur(input);

      expect(handleValidity.mock.lastCall?.[0].value).toBe('test');
      expect(handleValidity.mock.lastCall?.[0].validity.valid).toBe(true);
      expect(handleValidity.mock.lastCall?.[0].validity.valueMissing).toBe(false);
    });

    it('should correctly pass errors when validate function returns a string', async () => {
      const handleValidity = vi.fn((_state: FieldValidityState) => {});

      render(FieldValidityHost, {
        scenario: 'on-blur-string-error',
        onValidity: handleValidity,
      });

      const input = screen.getByRole('textbox') as HTMLInputElement;

      await fireEvent.focus(input);
      await fireEvent.blur(input);

      expect(handleValidity.mock.lastCall?.[0].error).toBe('error');
      expect(handleValidity.mock.lastCall?.[0].errors).toEqual(['error']);
    });

    it('should correctly pass errors when validate function returns an array of strings', async () => {
      const handleValidity = vi.fn((_state: FieldValidityState) => {});

      render(FieldValidityHost, {
        scenario: 'on-blur-array-error',
        onValidity: handleValidity,
      });

      const input = screen.getByRole('textbox') as HTMLInputElement;

      await fireEvent.focus(input);
      await fireEvent.blur(input);

      expect(handleValidity.mock.lastCall?.[0].error).toBe('1');
      expect(handleValidity.mock.lastCall?.[0].errors).toEqual(['1', '2']);
    });
  });
});
