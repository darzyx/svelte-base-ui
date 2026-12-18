import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Slider } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { renderAndHydrate } from '../../test/hydrate.js';
import SliderValueHost from './__fixtures__/SliderValueHost.svelte';

function mockRuntimeLocale(locale: string) {
  const NumberFormat = Intl.NumberFormat;
  const spy = vi
    .spyOn(Intl, 'NumberFormat')
    .mockImplementation(function MockNumberFormat(requestedLocale, options) {
      return new NumberFormat(requestedLocale ?? locale, options);
    });
  onTestFinished(() => spy.mockRestore());
}

describe('<Slider.Value />', () => {
  describeConformance(Slider.Value, () => ({
    wrapper: Slider.Root,
    refInstanceof: window.HTMLOutputElement,
  }));

  it('renders a single value', () => {
    render(SliderValueHost, { defaultValue: 40 });

    const sliderValue = screen.getByTestId('output');
    expect(sliderValue).toHaveTextContent('40');
  });

  it('renders a range', () => {
    render(SliderValueHost, { defaultValue: [40, 65] });

    const sliderValue = screen.getByTestId('output');
    expect(sliderValue).toHaveTextContent('40 – 65');
  });

  it('associates the output with every thumb input', () => {
    render(SliderValueHost, { defaultValue: [40, 65], withThumbs: true });

    const thumbIds = screen.getAllByRole('slider').map((thumb: HTMLElement) => thumb.id);

    expect(thumbIds).not.toContain('');
    expect(new Set(thumbIds).size).toBe(thumbIds.length);
    expect(screen.getByTestId('output')).toHaveAttribute('for', thumbIds.join(' '));
  });

  it('renders all thumb values', () => {
    render(SliderValueHost, { defaultValue: [40, 60, 80, 95] });

    const sliderValue = screen.getByTestId('output');
    expect(sliderValue).toHaveTextContent('40 – 60 – 80 – 95');
  });

  it('recomputes the formatted output when the format option changes', async () => {
    function formatValue(v: number, format?: Intl.NumberFormatOptions) {
      return new Intl.NumberFormat(undefined, format).format(v);
    }

    const { rerender } = render(SliderValueHost, { defaultValue: 40 });

    expect(screen.getByTestId('output').textContent).toBe(formatValue(40));

    await rerender({ defaultValue: 40, format: { style: 'currency', currency: 'USD' } });

    expect(screen.getByTestId('output').textContent).toBe(
      formatValue(40, { style: 'currency', currency: 'USD' }),
    );
  });

  describe('prop: children', () => {
    it('accepts a render function', () => {
      const format: Intl.NumberFormatOptions = {
        style: 'currency',
        currency: 'USD',
      };
      function formatValue(v: number) {
        return new Intl.NumberFormat(undefined, format).format(v);
      }
      const renderSpy = vi.fn();
      render(SliderValueHost, {
        defaultValue: [40, 60],
        format,
        onRenderChildren: renderSpy,
      });

      expect(renderSpy.mock.lastCall?.[0]).toEqual([formatValue(40), formatValue(60)]);
      expect(renderSpy.mock.lastCall?.[1]).toEqual([40, 60]);
    });
  });

  describe('server-side rendering', () => {
    it('hydrates without a mismatch, then uses the runtime locale', async () => {
      const format = { maximumFractionDigits: 1 };
      mockRuntimeLocale('de-DE');

      const result = await renderAndHydrate({
        component: SliderValueHost,
        props: {
          defaultValue: 1000,
          max: 2000,
          format,
        },
      });
      try {
        expect(result.ssrHtml).toContain((1000).toLocaleString('en-US', format));
        expect(screen.getByTestId('output').textContent).toBe(
          (1000).toLocaleString('de-DE', format),
        );
      } finally {
        result.cleanup();
      }
    });
  });
});
