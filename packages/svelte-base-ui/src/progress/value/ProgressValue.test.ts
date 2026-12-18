import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Progress } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { renderAndHydrate } from '../../test/hydrate.js';
import ProgressValueUpstreamHost from './__fixtures__/ProgressValueUpstreamHost.svelte';

function mockRuntimeLocale(locale: string) {
  const NumberFormat = Intl.NumberFormat;
  const spy = vi
    .spyOn(Intl, 'NumberFormat')
    .mockImplementation(function MockNumberFormat(requestedLocale, options) {
      return new NumberFormat(requestedLocale ?? locale, options);
    });
  onTestFinished(() => spy.mockRestore());
}

describe('<Progress.Value />', () => {
  describeConformance(Progress.Value, () => ({
    wrapper: Progress.Root,
    wrapperProps: { value: 40 },
    refInstanceof: window.HTMLSpanElement,
  }));

  describe('prop: children', () => {
    it('renders the value when children is not provided', () => {
      render(ProgressValueUpstreamHost, { value: 30 });

      const value = screen.getByTestId('value');
      expect(value.textContent).toBe((0.3).toLocaleString(undefined, { style: 'percent' }));
    });

    it('renders a formatted value when a format is provided', () => {
      const format: Intl.NumberFormatOptions = {
        style: 'currency',
        currency: 'USD',
      };
      function formatValue(v: number) {
        return new Intl.NumberFormat(undefined, format).format(v);
      }

      render(ProgressValueUpstreamHost, { value: 30, format });

      const value = screen.getByTestId('value');
      expect(value.textContent).toBe(formatValue(30));
    });

    describe('it accepts a render function', () => {
      it('numerical value', () => {
        const renderSpy = vi.fn();
        const format: Intl.NumberFormatOptions = {
          style: 'currency',
          currency: 'USD',
        };
        function formatValue(v: number) {
          return new Intl.NumberFormat(undefined, format).format(v);
        }

        render(ProgressValueUpstreamHost, {
          value: 30,
          format,
          onRenderValue: renderSpy,
        });

        expect(renderSpy.mock.lastCall?.[0]).toEqual(formatValue(30));
        expect(renderSpy.mock.lastCall?.[1]).toEqual(30);
      });

      it.each([null, Number.NaN])('indeterminate value %s', (value) => {
        const renderSpy = vi.fn();
        const format: Intl.NumberFormatOptions = {
          style: 'currency',
          currency: 'USD',
        };

        render(ProgressValueUpstreamHost, {
          value,
          format,
          onRenderValue: renderSpy,
        });

        expect(renderSpy.mock.lastCall?.[0]).toEqual('indeterminate');
        expect(renderSpy.mock.lastCall?.[1]).toEqual(value);
      });
    });
  });

  describe('server-side rendering', () => {
    it('hydrates without a mismatch, then uses the runtime locale', async () => {
      const format = { maximumFractionDigits: 1 };
      mockRuntimeLocale('de-DE');

      const result = await renderAndHydrate({
        component: ProgressValueUpstreamHost,
        props: {
          value: 1234.5,
          max: 2000,
          format,
        },
      });
      try {
        expect(result.ssrHtml).toContain((1234.5).toLocaleString('en-US', format));
        expect(screen.getByTestId('value').textContent).toBe(
          (1234.5).toLocaleString('de-DE', format),
        );
      } finally {
        result.cleanup();
      }
    });
  });
});
