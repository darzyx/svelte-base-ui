import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Field } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import FieldDescriptionHost from './__fixtures__/FieldDescriptionHost.svelte';

describe('<Field.Description />', () => {
  describeConformance(Field.Description, () => ({
    refInstanceof: window.HTMLParagraphElement,
    wrapper: Field.Root,
    renderTag: 'p',
  }));

  it('should set aria-describedby on the control automatically', () => {
    render(FieldDescriptionHost, { scenario: 'auto-describedby' });

    expect(screen.getByRole('textbox')).toHaveAttribute(
      'aria-describedby',
      screen.getByText('Message').id,
    );
  });

  it('should preserve user aria-describedby values on the control', () => {
    render(FieldDescriptionHost, { scenario: 'preserve-describedby' });

    expect(screen.getByRole('textbox').getAttribute('aria-describedby')).toBe(
      `external-description ${screen.getByText('Message').id}`,
    );
  });

  it('does not register an empty description id', () => {
    render(FieldDescriptionHost, { scenario: 'empty-id' });

    expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'external-description');
  });

  it('reflects the disabled state from Field.Item', () => {
    render(FieldDescriptionHost, { scenario: 'item-disabled' });

    expect(screen.getByTestId('description')).toHaveAttribute('data-disabled');
  });

  describe('prop: id', () => {
    it('describes the control with a custom id', () => {
      render(FieldDescriptionHost, { scenario: 'custom-id', descriptionId: 'custom' });

      expect(screen.getByText('Message')).toHaveAttribute('id', 'custom');
      expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'custom');
    });

    it('does not reference a missing id when given an empty id', async () => {
      const { rerender } = render(FieldDescriptionHost, {
        scenario: 'custom-id',
        descriptionId: '',
      });

      expect(screen.getByText('Message')).not.toHaveAttribute('id');
      expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-describedby');

      await rerender({ scenario: 'custom-id', descriptionId: undefined });

      const generatedId = screen.getByText('Message').getAttribute('id');
      expect(generatedId).toBeTruthy();
      expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', generatedId!);
    });
  });
});
