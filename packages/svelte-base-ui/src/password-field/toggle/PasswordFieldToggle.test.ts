import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { PasswordFieldPreview as PasswordField } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import PasswordFieldToggleHost from '../__fixtures__/PasswordFieldToggleHost.svelte';

describe('<PasswordField.Toggle />', () => {
  describeConformance(PasswordField.Toggle, () => ({
    refInstanceof: window.HTMLButtonElement,
    wrapper: PasswordField.Root,
    renderTag: 'button',
    isButtonLike: true,
  }));

  it('toggles the password visibility when clicked', async () => {
    render(PasswordFieldToggleHost, { scenario: 'basic' });

    const input = document.querySelector('input')!;
    const button = screen.getByRole('button');

    expect(input).toHaveAttribute('type', 'password');

    await fireEvent.click(button);
    expect(input).toHaveAttribute('type', 'text');

    await fireEvent.click(button);
    expect(input).toHaveAttribute('type', 'password');
  });

  it('reflects the visibility through aria-pressed and data-revealed', async () => {
    render(PasswordFieldToggleHost, { scenario: 'basic' });

    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(button).not.toHaveAttribute('data-revealed');

    await fireEvent.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button).toHaveAttribute('data-revealed', '');
  });

  it('stays a non-submitting button even if a consumer passes type="submit"', () => {
    render(PasswordFieldToggleHost, { scenario: 'untyped-submit-type' });

    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  });

  describe('accessible label', () => {
    it('does not set a default aria-label (the consumer provides a localized one)', () => {
      render(PasswordFieldToggleHost, { scenario: 'basic' });

      expect(screen.getByRole('button')).not.toHaveAttribute('aria-label');
    });
  });

  describe('prop: disabled', () => {
    it('disables the native button', () => {
      render(PasswordFieldToggleHost, { scenario: 'disabled' });

      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute('data-disabled', '');
    });
  });

  describe('prop: nativeButton', () => {
    it('toggles the password visibility when rendered as a non-native button', async () => {
      render(PasswordFieldToggleHost, { scenario: 'non-native' });

      const input = document.querySelector('input')!;
      const button = screen.getByRole('button');

      await fireEvent.click(button);
      expect(input).toHaveAttribute('type', 'text');
    });

    it('expresses disabled via aria-disabled and does not toggle when disabled', async () => {
      render(PasswordFieldToggleHost, { scenario: 'non-native-disabled' });

      const input = document.querySelector('input')!;
      const button = screen.getByRole('button');

      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).not.toBeDisabled();

      await fireEvent.click(button);
      expect(input).toHaveAttribute('type', 'password');
    });
  });

  it('does not toggle when a consumer click handler calls preventBaseUIHandler', async () => {
    render(PasswordFieldToggleHost, { scenario: 'prevent-handler' });

    await fireEvent.click(screen.getByRole('button'));
    expect(document.querySelector('input')).toHaveAttribute('type', 'password');
  });

  it('calls a consumer click handler and still toggles', async () => {
    const onClick = vi.fn();
    render(PasswordFieldToggleHost, { scenario: 'consumer-onclick', onClick });

    await fireEvent.click(screen.getByRole('button'));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(document.querySelector('input')).toHaveAttribute('type', 'text');
  });
});
