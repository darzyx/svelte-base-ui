import { expect, vi, describe, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import NumberFieldTestHost from '../__fixtures__/NumberFieldTestHost.svelte';

vi.mock('../../utils/platform/index.js', async () => {
  const actual =
    await vi.importActual<typeof import('../../utils/platform/index.js')>(
      '../../utils/platform/index.js',
    );

  return {
    ...actual,
    platform: {
      ...actual.platform,
      os: { ...actual.platform.os, ios: true, apple: true },
    },
  };
});

describe('<NumberField.Root /> iOS', () => {
  it('uses the decimal keyboard when negative values are impossible', () => {
    render(NumberFieldTestHost, { rootProps: { min: 0 } });

    expect(screen.getByRole('textbox')).toHaveAttribute('inputmode', 'decimal');
  });

  it('uses the text keyboard when negative values are allowed', () => {
    render(NumberFieldTestHost, { rootProps: { min: -5 } });

    expect(screen.getByRole('textbox')).toHaveAttribute('inputmode', 'text');
  });

  it('uses the text keyboard when no minimum is set', () => {
    render(NumberFieldTestHost, {});

    expect(screen.getByRole('textbox')).toHaveAttribute('inputmode', 'text');
  });
});
