import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { Field } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import FieldErrorHost from './__fixtures__/FieldErrorHost.svelte';

describe('<Field.Error />', () => {
  describeConformance(Field.Error, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: Field.Root,
    wrapperProps: { invalid: true },
    componentProps: { match: true },
    renderTag: 'div',
  }));

  it('should set aria-describedby on the control automatically', () => {
    render(FieldErrorHost, { scenario: 'auto-describedby' });

    expect(screen.getByRole('textbox')).toHaveAttribute(
      'aria-describedby',
      screen.getByText('Message').id,
    );
  });

  it('should show error messages by default', async () => {
    render(FieldErrorHost, { scenario: 'default-show' });

    expect(screen.queryByText('Message')).toBe(null);

    const input = screen.getByRole('textbox') as HTMLInputElement;

    await fireEvent.focus(input);
    await fireEvent.input(input, { target: { value: 'a' } });
    await fireEvent.input(input, { target: { value: '' } });
    await fireEvent.blur(input);
    expect(screen.queryByText('Message')).toBe(null);

    await fireEvent.click(screen.getByText('submit'));
    expect(screen.queryByText('Message')).not.toBe(null);
  });

  describe('prop: match', () => {
    it('should only render when `match` matches constraint validation', async () => {
      render(FieldErrorHost, { scenario: 'match-constraint' });

      expect(screen.queryByText('Message')).toBe(null);

      await fireEvent.click(screen.getByText('submit'));
      expect(screen.queryByText('Message')).not.toBe(null);

      const input = screen.getByRole('textbox') as HTMLInputElement;

      await fireEvent.focus(input);
      await fireEvent.input(input, { target: { value: 'a' } });
      expect(screen.queryByText('Message')).toBe(null);

      await fireEvent.input(input, { target: { value: '' } });
      expect(screen.queryByText('Message')).not.toBe(null);
    });

    it('should show custom errors', async () => {
      render(FieldErrorHost, { scenario: 'match-custom' });

      const input = screen.getByRole('textbox') as HTMLInputElement;

      await fireEvent.focus(input);
      await fireEvent.input(input, { target: { value: 'a' } });
      await fireEvent.blur(input);
      expect(screen.queryByText('Message')).toBe(null);

      await fireEvent.click(screen.getByText('submit'));
      expect(screen.queryByText('Message')).not.toBe(null);
    });

    it('uses `match={false}` as the default slot for Form errors', () => {
      render(FieldErrorHost, { scenario: 'match-false-form-errors' });

      expect(screen.queryByText('Username is required.')).toBe(null);
      expect(screen.queryByText('Username must be at least 8 characters.')).toBe(null);
      expect(screen.queryByText('Username can only include lowercase letters.')).toBe(null);
      expect(screen.getByTestId('default-error')).toHaveTextContent('Username is reserved');
    });

    it('uses an omitted `match` as the default slot for Form errors', () => {
      render(FieldErrorHost, { scenario: 'match-omitted-form-errors' });

      expect(screen.queryByText('Username is required.')).toBe(null);
      expect(screen.queryByText('Username must be at least 8 characters.')).toBe(null);
      expect(screen.queryByText('Username can only include lowercase letters.')).toBe(null);
      expect(screen.getByTestId('default-error')).toHaveTextContent('Username is reserved');
    });

    it('uses the Field.Control name fallback for Form errors', async () => {
      render(FieldErrorHost, { scenario: 'control-name-fallback' });

      const control = screen.getByRole('textbox');

      expect(control).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByTestId('default-error')).toHaveTextContent('Email is already taken');

      await fireEvent.input(control, { target: { value: 'next@example.com' } });

      expect(control).not.toHaveAttribute('aria-invalid');
      expect(screen.queryByTestId('default-error')).toBe(null);
    });

    it('ignores inherited Form error properties', () => {
      render(FieldErrorHost, { scenario: 'inherited-form-error' });

      expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
      expect(screen.queryByTestId('default-error')).toBe(null);
    });

    it('renders Form error arrays as a list', () => {
      render(FieldErrorHost, { scenario: 'form-error-array' });

      const list = screen.getByTestId('default-error').querySelector('ul');
      expect(list).not.toBe(null);
      expect(list?.querySelectorAll('li')).toHaveLength(2);
      expect(screen.getByText('Username is reserved')).not.toBe(null);
      expect(screen.getByText('Username is too short')).not.toBe(null);
    });

    it('renders single-item Form error arrays as text', () => {
      render(FieldErrorHost, { scenario: 'form-error-single-array' });

      expect(screen.getByTestId('default-error').querySelector('ul')).toBe(null);
      expect(screen.getByTestId('default-error')).toHaveTextContent('Username is reserved');
    });

    it('renders client validation error arrays as a list', async () => {
      render(FieldErrorHost, { scenario: 'client-error-array' });

      await fireEvent.click(screen.getByText('submit'));

      const list = screen.getByTestId('default-error').querySelector('ul');
      expect(list).not.toBe(null);
      expect(list?.querySelectorAll('li')).toHaveLength(2);
      expect(screen.getByText('First error')).not.toBe(null);
      expect(screen.getByText('Second error')).not.toBe(null);
    });

    it('does not register an empty error id', () => {
      render(FieldErrorHost, { scenario: 'empty-id' });

      expect(screen.getByRole('textbox')).toHaveAttribute(
        'aria-describedby',
        'external-description',
      );
    });

    it('ignores empty Form error arrays', () => {
      render(FieldErrorHost, { scenario: 'empty-form-error-array' });

      expect(screen.queryByTestId('default-error')).toBe(null);
      expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
    });

    it('uses `match={false}` as the default slot for client validation errors', async () => {
      render(FieldErrorHost, { scenario: 'match-false-client-error' });

      expect(screen.queryByTestId('default-error')).toBe(null);

      await fireEvent.click(screen.getByText('submit'));

      expect(screen.getByTestId('default-error')).not.toBe(null);
    });

    it('uses the client validation path for specific matches when Form errors are present', async () => {
      render(FieldErrorHost, { scenario: 'specific-match-with-form-errors' });

      await fireEvent.click(screen.getByText('submit'));

      expect(screen.getByTestId('custom-error')).toHaveTextContent('Client validation error');
      expect(screen.getByTestId('custom-error')).not.toHaveTextContent('Username is reserved');
      expect(screen.getByTestId('default-error')).toHaveTextContent('Username is reserved');
    });

    it('always renders the error message when `match` is true', () => {
      render(FieldErrorHost, { scenario: 'match-true' });

      expect(screen.queryByText('Message')).not.toBe(null);
    });
  });

  describe('prop: id', () => {
    it('describes the control with a custom id', () => {
      render(FieldErrorHost, { scenario: 'custom-id', errorId: 'custom' });

      expect(screen.getByText('Message')).toHaveAttribute('id', 'custom');
      expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'custom');
    });

    it('does not reference a missing id when given an empty id', async () => {
      const { rerender } = render(FieldErrorHost, { scenario: 'custom-id', errorId: '' });

      expect(screen.getByText('Message')).not.toHaveAttribute('id');
      expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-describedby');

      await rerender({ scenario: 'custom-id', errorId: undefined });

      const generatedId = screen.getByText('Message').getAttribute('id');
      expect(generatedId).toBeTruthy();
      expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', generatedId!);
    });
  });
});
