import { expect, describe, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { NumberField } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import NumberFieldTestHost from '../__fixtures__/NumberFieldTestHost.svelte';

describe('<NumberField.Decrement />', () => {
  describeConformance(NumberField.Decrement, () => ({
    refInstanceof: HTMLButtonElement,
    wrapper: NumberField.Root,
    renderTag: 'button',
    isButtonLike: true,
  }));

  describe('prop: snapOnStep', () => {
    it('should decrement by exact step without rounding when snapOnStep is false', async () => {
      render(NumberFieldTestHost, {
        rootProps: { defaultValue: 2.7, step: 2, snapOnStep: false },
        withDecrement: true,
      });

      const button = screen.getByRole('button');
      await fireEvent.click(button);

      expect(screen.getByRole('textbox')).toHaveValue((0.7).toLocaleString());
    });

    it('should snap on decrement when snapOnStep is true', async () => {
      render(NumberFieldTestHost, {
        rootProps: { defaultValue: 1.3, snapOnStep: true },
        withDecrement: true,
      });

      const button = screen.getByRole('button');
      await fireEvent.click(button);

      expect(screen.getByRole('textbox')).toHaveValue('1');

      await fireEvent.input(screen.getByRole('textbox'), { target: { value: '1.9' } });
      await fireEvent.click(button);

      expect(screen.getByRole('textbox')).toHaveValue('1');

      await fireEvent.input(screen.getByRole('textbox'), { target: { value: '-0.2' } });
      await fireEvent.click(button);

      expect(screen.getByRole('textbox')).toHaveValue('-1');
    });

    it('should decrement with respect to the min value', async () => {
      render(NumberFieldTestHost, {
        rootProps: { defaultValue: 8, min: 1, step: 2, snapOnStep: true },
        withDecrement: true,
      });

      const button = screen.getByRole('button');
      const input = screen.getByRole('textbox');

      await fireEvent.click(button);
      expect(input).toHaveValue('7');

      await fireEvent.click(button);
      expect(input).toHaveValue('5');

      await fireEvent.input(input, { target: { value: '9.112' } });
      await fireEvent.click(button);
      expect(input).toHaveValue('9');

      await fireEvent.input(input, { target: { value: '1.112' } });
      await fireEvent.click(button);
      expect(input).toHaveValue('1');
    });
  });
});
