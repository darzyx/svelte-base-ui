import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { Meter } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import MeterLabelUpstreamHost from './__fixtures__/MeterLabelUpstreamHost.svelte';

describe('<Meter.Label />', () => {
  describeConformance(Meter.Label, () => ({
    wrapper: Meter.Root,
    wrapperProps: { value: 50 },
    refInstanceof: window.HTMLSpanElement,
  }));

  it('updates and clears the meter label association', async () => {
    render(MeterLabelUpstreamHost);

    const meter = screen.getByRole('meter');
    expect(meter).toHaveAttribute('aria-labelledby', 'label-a');

    await fireEvent.click(screen.getByRole('button', { name: 'Change id' }));
    expect(meter).toHaveAttribute('aria-labelledby', 'label-b');

    await fireEvent.click(screen.getByRole('button', { name: 'Remove label' }));
    expect(meter).not.toHaveAttribute('aria-labelledby');
  });

  it('throws a descriptive error when rendered outside <Meter.Root>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(Meter.Label)).toThrow(
        'Base UI: MeterRootContext is missing. Meter parts must be placed within <Meter.Root>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  describe('prop: render', () => {
    it('labels the meter with the id of the render element', () => {
      render(MeterLabelUpstreamHost, { scenario: 'render-custom-id' });

      expect(screen.getByText('Battery')).toHaveAttribute('id', 'custom');
      expect(screen.getByRole('meter')).toHaveAttribute('aria-labelledby', 'custom');
    });

    it('does not reference a missing id when the render element removes it', () => {
      render(MeterLabelUpstreamHost, { scenario: 'render-remove-id' });

      expect(screen.getByText('Battery')).not.toHaveAttribute('id');
      expect(screen.getByRole('meter')).not.toHaveAttribute('aria-labelledby');
    });
  });
});
