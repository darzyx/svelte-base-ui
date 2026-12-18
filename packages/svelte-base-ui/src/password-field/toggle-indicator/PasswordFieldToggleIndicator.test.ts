import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { PasswordField } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import PasswordFieldToggleIndicatorHost from '../__fixtures__/PasswordFieldToggleIndicatorHost.svelte';

describe('<PasswordField.ToggleIndicator />', () => {
  describeConformance(PasswordField.ToggleIndicator, () => ({
    refInstanceof: window.HTMLSpanElement,
    wrapper: PasswordField.Root,
    renderTag: 'span',
  }));

  it('throws a descriptive error when rendered outside <PasswordField.Root>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(PasswordField.ToggleIndicator)).toThrow(
        'PasswordFieldRootContext is missing. PasswordField parts must be placed within <PasswordField.Root>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('is hidden from assistive technology', () => {
    render(PasswordFieldToggleIndicatorHost, { scenario: 'aria-hidden' });

    expect(screen.getByTestId('indicator')).toHaveAttribute('aria-hidden', 'true');
  });

  it('stays mounted without match and reflects the visibility through data-revealed', async () => {
    render(PasswordFieldToggleIndicatorHost, { scenario: 'basic' });

    const indicator = screen.getByTestId('indicator');
    expect(indicator).not.toHaveAttribute('data-revealed');

    await fireEvent.click(screen.getByRole('button'));
    expect(screen.getByTestId('indicator')).toBe(indicator);
    expect(indicator).toHaveAttribute('data-revealed', '');

    await fireEvent.click(screen.getByRole('button'));
    expect(screen.getByTestId('indicator')).toBe(indicator);
    expect(indicator).not.toHaveAttribute('data-revealed');
  });

  it.each([
    { name: 'its toggle is disabled', rootDisabled: false, toggleDisabled: true, disabled: true },
    { name: 'the root is disabled', rootDisabled: true, toggleDisabled: false, disabled: true },
    { name: 'neither is disabled', rootDisabled: false, toggleDisabled: false, disabled: false },
  ])(
    'reflects the disabled state when $name',
    ({ rootDisabled, toggleDisabled, disabled }) => {
      render(PasswordFieldToggleIndicatorHost, {
        scenario: 'inside-toggle-disabled',
        rootDisabled,
        toggleDisabled,
      });

      const indicator = screen.getByTestId('indicator');
      expect(indicator.hasAttribute('data-disabled')).toBe(disabled);
      expect(indicator).toHaveClass(disabled ? 'disabled' : 'enabled');
    },
  );

  it.each([
    { name: 'disabled', rootDisabled: true },
    { name: 'enabled', rootDisabled: false },
  ])(
    "follows the root's disabled state outside a toggle when the root is $name",
    ({ rootDisabled }) => {
      render(PasswordFieldToggleIndicatorHost, {
        scenario: 'outside-toggle-disabled',
        rootDisabled,
      });

      expect(screen.getByTestId('indicator').hasAttribute('data-disabled')).toBe(rootDisabled);
    },
  );

  describe('prop: match', () => {
    it.each([
      { name: 'revealed', match: 'on' as const, initiallyRendered: false },
      { name: 'masked', match: 'off' as const, initiallyRendered: true },
    ])('renders only while the password is $name', async ({ match, initiallyRendered }) => {
      render(PasswordFieldToggleIndicatorHost, { scenario: 'match', match });

      expect(screen.queryByTestId('indicator') !== null).toBe(initiallyRendered);

      await fireEvent.click(screen.getByRole('button'));
      expect(screen.queryByTestId('indicator') !== null).toBe(!initiallyRendered);

      await fireEvent.click(screen.getByRole('button'));
      expect(screen.queryByTestId('indicator') !== null).toBe(initiallyRendered);
    });

    it('does not invoke the render snippet while not rendered', () => {
      const onRenderCalled = vi.fn();
      render(PasswordFieldToggleIndicatorHost, {
        scenario: 'match-lazy-render',
        onRenderCalled,
      });

      expect(onRenderCalled).not.toHaveBeenCalled();
      expect(screen.queryByTestId('indicator')).toBe(null);
      expect(document.querySelector('input')).not.toBe(null);
    });
  });
});
