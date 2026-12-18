import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { PasswordFieldPreview as PasswordField } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import PasswordFieldGroupHost from '../__fixtures__/PasswordFieldGroupHost.svelte';

describe('<PasswordField.Group />', () => {
  describeConformance(PasswordField.Group, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: PasswordField.Root,
  }));

  it('reflects the revealed state through data-revealed and class callbacks', async () => {
    render(PasswordFieldGroupHost, { scenario: 'revealed-state' });

    const group = screen.getByTestId('group');
    expect(group).toHaveClass('revealed');
    expect(group).toHaveAttribute('data-revealed', '');

    await fireEvent.click(screen.getByRole('button'));

    expect(group).toHaveClass('hidden');
    expect(group).not.toHaveAttribute('data-revealed');
  });

  it('has data-disabled when the Root is disabled', () => {
    render(PasswordFieldGroupHost, { scenario: 'root-disabled' });

    expect(screen.getByTestId('group')).toHaveAttribute('data-disabled', '');
  });

  it('has data-disabled when a surrounding Field.Root is disabled', () => {
    render(PasswordFieldGroupHost, { scenario: 'field-disabled' });

    expect(screen.getByTestId('group')).toHaveAttribute('data-disabled', '');
  });

  it('reflects the Field state', async () => {
    render(PasswordFieldGroupHost, { scenario: 'field-state' });

    const group = screen.getByTestId('group');
    expect(group).toHaveAttribute('data-invalid', '');
    expect(group).not.toHaveAttribute('data-focused');

    const input = document.querySelector('input')!;
    input.focus();
    await fireEvent.focus(input);

    expect(group).toHaveAttribute('data-focused', '');
  });
});
