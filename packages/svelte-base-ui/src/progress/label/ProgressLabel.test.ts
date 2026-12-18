import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { Progress } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ProgressLabelUpstreamHost from './__fixtures__/ProgressLabelUpstreamHost.svelte';

describe('<Progress.Label />', () => {
  describeConformance(Progress.Label, () => ({
    wrapper: Progress.Root,
    wrapperProps: { value: 40 },
    refInstanceof: window.HTMLSpanElement,
  }));

  it('updates and clears the progress bar label association', async () => {
    render(ProgressLabelUpstreamHost);

    const progressbar = screen.getByRole('progressbar');
    expect(progressbar).toHaveAttribute('aria-labelledby', 'label-a');

    await fireEvent.click(screen.getByRole('button', { name: 'Change id' }));
    expect(progressbar).toHaveAttribute('aria-labelledby', 'label-b');

    await fireEvent.click(screen.getByRole('button', { name: 'Remove label' }));
    expect(progressbar).not.toHaveAttribute('aria-labelledby');
  });

  it('throws a descriptive error when rendered outside <Progress.Root>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(Progress.Label)).toThrow(
        'Base UI: ProgressRootContext is missing. Progress parts must be placed within <Progress.Root>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  describe('prop: render', () => {
    it('labels the progressbar with the id of the render element', () => {
      render(ProgressLabelUpstreamHost, { scenario: 'render-custom-id' });

      expect(screen.getByText('Upload')).toHaveAttribute('id', 'custom');
      expect(screen.getByRole('progressbar')).toHaveAttribute('aria-labelledby', 'custom');
    });

    it('does not reference a missing id when the render element removes it', () => {
      render(ProgressLabelUpstreamHost, { scenario: 'render-remove-id' });

      expect(screen.getByText('Upload')).not.toHaveAttribute('id');
      expect(screen.getByRole('progressbar')).not.toHaveAttribute('aria-labelledby');
    });
  });
});
