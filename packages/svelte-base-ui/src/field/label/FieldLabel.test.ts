import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Field } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import FieldLabelHost from './__fixtures__/FieldLabelHost.svelte';

describe('<Field.Label />', () => {
  describeConformance(Field.Label, () => ({
    refInstanceof: window.HTMLLabelElement,
    wrapper: Field.Root,
    renderTag: 'label',
  }));

  it('should set htmlFor referencing the control automatically', () => {
    render(FieldLabelHost, { scenario: 'auto-for' });

    expect(screen.getByTestId('label')).toHaveAttribute('for', screen.getByRole('textbox').id);
  });

  it('when nativeLabel={false}, clicking focuses the associated control', async () => {
    const user = userEvent.setup();
    render(FieldLabelHost, { scenario: 'non-native-focus' });

    const label = screen.getByTestId('label');
    const control = screen.getByTestId('control');

    expect(label).not.toHaveAttribute('for');

    await user.click(label);
    expect(control).toHaveFocus();
  });

  describe('control selection', () => {
    it('keeps the selected control id when another control unmounts', async () => {
      const { rerender } = render(FieldLabelHost, {
        scenario: 'control-selection',
        first: true,
        second: true,
      });

      expect(screen.getByTestId('label')).toHaveAttribute('for', 'a');

      await rerender({ scenario: 'control-selection', first: true, second: false });

      expect(screen.getByTestId('label')).toHaveAttribute('for', 'a');
    });

    it('falls over to the remaining control when the selected one unmounts', async () => {
      const { rerender } = render(FieldLabelHost, {
        scenario: 'control-selection',
        first: true,
        second: true,
      });

      expect(screen.getByTestId('label')).toHaveAttribute('for', 'a');

      await rerender({ scenario: 'control-selection', first: false, second: true });

      expect(screen.getByTestId('label')).toHaveAttribute('for', 'b');
    });
  });

  it('reflects the disabled state from Field.Item', () => {
    render(FieldLabelHost, { scenario: 'item-disabled' });

    expect(screen.getByTestId('label')).toHaveAttribute('data-disabled');
  });

  describe('dev warnings', () => {
    it('does not warn by default', () => {
      const errorSpy = vi
        .spyOn(console, 'error')
        .mockName('console.error')
        .mockImplementation(() => {});

      try {
        render(FieldLabelHost, { scenario: 'warn-default' });
        expect(errorSpy).not.toHaveBeenCalled();
      } finally {
        errorSpy.mockRestore();
      }
    });

    it('does not warn when the render function returns no element', () => {
      const errorSpy = vi
        .spyOn(console, 'error')
        .mockName('console.error')
        .mockImplementation(() => {});

      try {
        render(FieldLabelHost, { scenario: 'warn-empty-render' });
        expect(errorSpy).not.toHaveBeenCalled();
      } finally {
        errorSpy.mockRestore();
      }
    });

    it('errors if nativeLabel=true but ref is not a label', () => {
      const errorSpy = vi
        .spyOn(console, 'error')
        .mockName('console.error')
        .mockImplementation(() => {});

      try {
        render(FieldLabelHost, { scenario: 'warn-native-div' });

        expect(errorSpy).toHaveBeenCalledTimes(1);
        expect(errorSpy).toHaveBeenCalledWith(
          expect.stringContaining(
            'Base UI: <Field.Label> expected a <label> element because the `nativeLabel` prop is true. ' +
              'Rendering a non-<label> disables native label association, so `htmlFor` will not ' +
              'work. Use a real <label> in the `render` prop, or set `nativeLabel` to `false`.',
          ),
        );
      } finally {
        errorSpy.mockRestore();
      }
    });

    it('errors if nativeLabel=false but ref is a label', () => {
      const errorSpy = vi
        .spyOn(console, 'error')
        .mockName('console.error')
        .mockImplementation(() => {});

      try {
        render(FieldLabelHost, { scenario: 'warn-non-native-label' });

        expect(errorSpy).toHaveBeenCalledTimes(1);
        expect(errorSpy).toHaveBeenCalledWith(
          expect.stringContaining(
            'Base UI: <Field.Label> expected a non-<label> element because the `nativeLabel` prop is false. ' +
              'Rendering a <label> assumes native label behavior while Base UI treats it as ' +
              'non-native, which can cause unexpected pointer behavior. Use a non-<label> in the ' +
              '`render` prop, or set `nativeLabel` to `true`.',
          ),
        );
      } finally {
        errorSpy.mockRestore();
      }
    });
  });

  describe('prop: id', () => {
    it('labels the control with a custom id and updates when the id changes', async () => {
      const { rerender } = render(FieldLabelHost, { scenario: 'custom-id', labelId: 'first' });

      expect(screen.getByText('Label')).toHaveAttribute('id', 'first');
      expect(screen.getByRole('textbox')).toHaveAttribute('aria-labelledby', 'first');

      await rerender({ scenario: 'custom-id', labelId: 'second' });

      expect(screen.getByText('Label')).toHaveAttribute('id', 'second');
      expect(screen.getByRole('textbox')).toHaveAttribute('aria-labelledby', 'second');
    });

    it('does not reference a missing id when given an empty id', async () => {
      const { rerender } = render(FieldLabelHost, { scenario: 'custom-id', labelId: '' });

      expect(screen.getByText('Label')).not.toHaveAttribute('id');
      expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-labelledby');

      await rerender({ scenario: 'custom-id', labelId: undefined });

      const generatedId = screen.getByText('Label').getAttribute('id');
      expect(generatedId).toBeTruthy();
      expect(screen.getByRole('textbox')).toHaveAttribute('aria-labelledby', generatedId!);
    });
  });
});
