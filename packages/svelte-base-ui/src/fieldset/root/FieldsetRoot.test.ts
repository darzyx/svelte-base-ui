import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { Fieldset } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import FieldsetRootHost from './__fixtures__/FieldsetRootHost.svelte';

describe('<Fieldset.Root />', () => {
  describeConformance(Fieldset.Root, () => ({
    refInstanceof: window.HTMLFieldSetElement,
    renderTag: 'fieldset',
  }));

  it('sets the native disabled attribute', () => {
    render(FieldsetRootHost, { scenario: 'native-disabled' });

    expect(screen.getByTestId('fieldset')).toHaveAttribute('disabled');
    expect(screen.getByRole('textbox')).toBeDisabled();
  });

  it('keeps nested fieldsets disabled when an ancestor fieldset is disabled', () => {
    render(FieldsetRootHost, { scenario: 'nested-ancestor-disabled' });

    expect(screen.getByTestId('control')).toHaveAttribute('disabled');
  });

  it('updates nested disabled precedence in both directions', async () => {
    render(FieldsetRootHost, { scenario: 'nested-disabled-precedence' });

    expect(screen.getByTestId('control')).toBeDisabled();
    expect(screen.getByTestId('root')).toHaveAttribute('data-disabled');

    await fireEvent.click(screen.getByRole('button', { name: 'Disable outer' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Enable inner' }));
    expect(screen.getByTestId('control')).toBeDisabled();
    expect(screen.getByTestId('root')).toHaveAttribute('data-disabled');

    await fireEvent.click(screen.getByRole('button', { name: 'Enable outer' }));
    expect(screen.getByTestId('control')).not.toBeDisabled();
    expect(screen.getByTestId('root')).not.toHaveAttribute('data-disabled');
  });

  it('passes disabled to rendered Base UI roots', () => {
    render(FieldsetRootHost, { scenario: 'rendered-base-ui-roots' });

    expect(screen.getByTestId('radio-group')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByTestId('checkbox')).toHaveAttribute('data-disabled');
    expect(screen.getByTestId('slider-control')).toHaveAttribute('data-disabled');
  });
});
