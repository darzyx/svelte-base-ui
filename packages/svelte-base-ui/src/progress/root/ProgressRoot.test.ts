import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Progress } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { renderAndHydrate } from '../../test/hydrate.js';
import ProgressRootUpstreamHost from './__fixtures__/ProgressRootUpstreamHost.svelte';

function mockRuntimeLocale(locale: string) {
  const NumberFormat = Intl.NumberFormat;
  const spy = vi
    .spyOn(Intl, 'NumberFormat')
    .mockImplementation(function MockNumberFormat(requestedLocale, options) {
      return new NumberFormat(requestedLocale ?? locale, options);
    });
  onTestFinished(() => spy.mockRestore());
}

function formatPercent(value: number) {
  return value.toLocaleString(undefined, { style: 'percent' });
}

describe('<Progress.Root />', () => {
  describeConformance(Progress.Root, () => ({
    refInstanceof: window.HTMLDivElement,
    componentProps: { value: 50 },
  }));

  describe('ARIA attributes', () => {
    it('sets the correct aria attributes', () => {
      render(ProgressRootUpstreamHost, {
        scenario: 'aria-full',
        value: 30,
      });

      const progressbar = screen.getByRole('progressbar');
      const label = screen.getByText('Downloading');

      expect(progressbar).toHaveAttribute('aria-valuenow', '30');
      expect(progressbar).toHaveAttribute('aria-valuemin', '0');
      expect(progressbar).toHaveAttribute('aria-valuemax', '100');
      expect(progressbar).toHaveAttribute(
        'aria-valuetext',
        (0.3).toLocaleString(undefined, { style: 'percent' }),
      );
      expect(progressbar.getAttribute('aria-labelledby')).toBe(label.getAttribute('id'));
    });

    it('should update aria-valuenow when value changes', async () => {
      const { rerender } = render(ProgressRootUpstreamHost, {
        scenario: 'composed',
        value: 50,
      });
      const progressbar = screen.getByRole('progressbar');
      await rerender({ scenario: 'composed', value: 77 });
      expect(progressbar).toHaveAttribute('aria-valuenow', '77');
    });
  });

  describe('data attributes', () => {
    it('keeps every composed part synchronized through the status cycle', async () => {
      const { rerender } = render(ProgressRootUpstreamHost, {
        scenario: 'composed',
        value: null,
      });
      const progressbar = screen.getByRole('progressbar');
      const value = screen.getByTestId('value');
      const indicator = screen.getByTestId('indicator');
      const parts = [
        progressbar,
        screen.getByTestId('label'),
        value,
        screen.getByTestId('track'),
        indicator,
      ];

      parts.forEach((part) => {
        expect(part).toHaveAttribute('data-indeterminate');
        expect(part).not.toHaveAttribute('data-progressing');
        expect(part).not.toHaveAttribute('data-complete');
      });
      expect(progressbar).not.toHaveAttribute('aria-valuenow');
      expect(progressbar).toHaveAttribute('aria-valuetext', 'indeterminate progress');
      expect(value).toHaveTextContent('');
      expect(indicator.style.width).toBe('');

      await rerender({ scenario: 'composed', value: 50 });
      parts.forEach((part) => {
        expect(part).not.toHaveAttribute('data-indeterminate');
        expect(part).toHaveAttribute('data-progressing');
        expect(part).not.toHaveAttribute('data-complete');
      });
      expect(progressbar).toHaveAttribute('aria-valuenow', '50');
      expect(value.textContent).toBe(formatPercent(0.5));
      expect(indicator.style.width).toBe('50%');

      await rerender({ scenario: 'composed', value: 100 });
      parts.forEach((part) => {
        expect(part).not.toHaveAttribute('data-indeterminate');
        expect(part).not.toHaveAttribute('data-progressing');
        expect(part).toHaveAttribute('data-complete');
      });
      expect(progressbar).toHaveAttribute('aria-valuenow', '100');
      expect(value.textContent).toBe(formatPercent(1));
      expect(indicator.style.width).toBe('100%');

      await rerender({ scenario: 'composed', value: null });
      parts.forEach((part) => {
        expect(part).toHaveAttribute('data-indeterminate');
        expect(part).not.toHaveAttribute('data-progressing');
        expect(part).not.toHaveAttribute('data-complete');
      });
      expect(progressbar).not.toHaveAttribute('aria-valuenow');
      expect(progressbar).toHaveAttribute('aria-valuetext', 'indeterminate progress');
      expect(value).toHaveTextContent('');
      expect(indicator.style.width).toBe('');
    });
  });

  describe('range', () => {
    it('normalizes the formatted value, aria-valuetext, and indicator within a custom range', () => {
      const expected = (0.5).toLocaleString(undefined, { style: 'percent' });

      render(ProgressRootUpstreamHost, {
        scenario: 'value-and-indicator',
        min: 20,
        max: 40,
        value: 30,
      });

      const progressbar = screen.getByRole('progressbar');
      expect(screen.getByTestId('indicator').style.width).toBe('50%');
      expect(screen.getByTestId('value').textContent).toBe(expected);
      expect(progressbar).toHaveAttribute('aria-valuetext', expected);
    });

    it('clamps aria-valuenow, the value text, and the indicator when the value overshoots max', () => {
      const expected = (1).toLocaleString(undefined, { style: 'percent' });

      render(ProgressRootUpstreamHost, {
        scenario: 'value-and-indicator',
        min: 0,
        max: 40,
        value: 50,
      });

      const progressbar = screen.getByRole('progressbar');
      expect(progressbar).toHaveAttribute('aria-valuenow', '40');
      expect(progressbar).toHaveAttribute('aria-valuemax', '40');
      expect(progressbar).toHaveAttribute('aria-valuetext', expected);
      expect(screen.getByTestId('value').textContent).toBe(expected);
      expect(screen.getByTestId('indicator').style.width).toBe('100%');
    });

    it('clamps aria-valuenow, the value text, and the indicator when the value undershoots min', () => {
      const expected = (0).toLocaleString(undefined, { style: 'percent' });

      render(ProgressRootUpstreamHost, {
        scenario: 'value-and-indicator',
        min: 20,
        max: 40,
        value: 10,
      });

      const progressbar = screen.getByRole('progressbar');
      expect(progressbar).toHaveAttribute('aria-valuenow', '20');
      expect(progressbar).toHaveAttribute('aria-valuemin', '20');
      expect(progressbar).toHaveAttribute('aria-valuetext', expected);
      expect(screen.getByTestId('value').textContent).toBe(expected);
      expect(screen.getByTestId('indicator').style.width).toBe('0%');
    });

    it.each([
      { value: 50, expectedValue: 40 },
      { value: 10, expectedValue: 20 },
    ])(
      'formats the clamped value $expectedValue when a custom-formatted value $value is outside the range',
      ({ value, expectedValue }) => {
        const format: Intl.NumberFormatOptions = {
          style: 'currency',
          currency: 'USD',
        };
        const expected = new Intl.NumberFormat(undefined, format).format(expectedValue);
        const getAriaValueText = vi.fn((formattedValue: string | null, rawValue: number | null) => {
          return `${formattedValue} (raw: ${rawValue})`;
        });

        render(ProgressRootUpstreamHost, {
          scenario: 'value-only',
          min: 20,
          max: 40,
          value,
          format,
          getAriaValueText,
        });

        const progressbar = screen.getByRole('progressbar');
        expect(progressbar).toHaveAttribute('aria-valuenow', String(expectedValue));
        expect(screen.getByTestId('value').textContent).toBe(expected);
        expect(getAriaValueText).toHaveBeenLastCalledWith(expected, value);
        expect(progressbar).toHaveAttribute('aria-valuetext', `${expected} (raw: ${value})`);
      },
    );

    it('reports complete when the value reaches or exceeds max', () => {
      render(ProgressRootUpstreamHost, {
        scenario: 'track-only',
        min: 0,
        max: 40,
        value: 45,
      });

      expect(screen.getByRole('progressbar')).toHaveAttribute('data-complete');
    });

    it('normalizes aria attributes when min equals max', () => {
      const expected = (0).toLocaleString(undefined, { style: 'percent' });

      render(ProgressRootUpstreamHost, {
        scenario: 'value-and-indicator',
        min: 5,
        max: 5,
        value: 5,
      });

      const progressbar = screen.getByRole('progressbar');
      expect(progressbar).toHaveAttribute('aria-valuenow', '5');
      expect(progressbar).toHaveAttribute('aria-valuetext', expected);
      expect(screen.getByTestId('value').textContent).toBe(expected);
      expect(screen.getByTestId('indicator').style.width).toBe('0%');
    });

    it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
      'keeps non-finite value %s indeterminate',
      (value) => {
        render(ProgressRootUpstreamHost, {
          scenario: 'composed',
          value,
        });

        const progressbar = screen.getByRole('progressbar');
        expect(progressbar).toHaveAttribute('data-indeterminate');
        expect(progressbar).not.toHaveAttribute('aria-valuenow');
        expect(progressbar).toHaveAttribute('aria-valuetext', 'indeterminate progress');
        expect(screen.getByTestId('value')).toHaveTextContent('');
        expect(screen.getByTestId('indicator').style.width).toBe('');
      },
    );
  });

  describe('prop: getAriaValueText', () => {
    it('receives the formatted and raw values for determinate and indeterminate states', async () => {
      const getAriaValueText = vi.fn((formattedValue: string | null, value: number | null) =>
        value == null ? 'Waiting to start' : `${formattedValue} uploaded`,
      );

      const { rerender } = render(ProgressRootUpstreamHost, {
        scenario: 'value-only',
        value: 30,
        getAriaValueText,
      });

      const progressbar = screen.getByRole('progressbar');
      const formattedValue = formatPercent(0.3);
      expect(getAriaValueText).toHaveBeenLastCalledWith(formattedValue, 30);
      expect(progressbar).toHaveAttribute('aria-valuetext', `${formattedValue} uploaded`);
      expect(screen.getByTestId('value').textContent).toBe(formattedValue);

      await rerender({
        scenario: 'value-only',
        value: null,
        getAriaValueText,
      });

      expect(getAriaValueText).toHaveBeenLastCalledWith('', null);
      expect(progressbar).toHaveAttribute('aria-valuetext', 'Waiting to start');
      expect(screen.getByTestId('value')).toHaveTextContent('');
    });
  });

  describe('prop: format', () => {
    it('formats the value', () => {
      const format: Intl.NumberFormatOptions = {
        style: 'currency',
        currency: 'USD',
      };
      function formatValue(v: number) {
        return new Intl.NumberFormat(undefined, format).format(v);
      }

      render(ProgressRootUpstreamHost, {
        scenario: 'value-and-indicator',
        value: 30,
        format,
      });

      const value = screen.getByTestId('value');
      const progressbar = screen.getByRole('progressbar');
      expect(value.textContent).toBe(formatValue(30));
      expect(progressbar).toHaveAttribute('aria-valuetext', formatValue(30));
    });

    it('reflects format changes without lagging a commit', async () => {
      const usd: Intl.NumberFormatOptions = { style: 'currency', currency: 'USD' };
      const eur: Intl.NumberFormatOptions = { style: 'currency', currency: 'EUR' };
      function formatValue(v: number, options: Intl.NumberFormatOptions) {
        return new Intl.NumberFormat(undefined, options).format(v);
      }

      const { rerender } = render(ProgressRootUpstreamHost, {
        scenario: 'value-only',
        value: 30,
        format: usd,
      });

      const value = screen.getByTestId('value');
      expect(value.textContent).toBe(formatValue(30, usd));

      await rerender({
        scenario: 'value-only',
        value: 30,
        format: eur,
      });
      expect(value.textContent).toBe(formatValue(30, eur));
    });
  });

  describe('prop: locale', () => {
    it('sets the locale when formatting the value', () => {
      // In German locale, numbers use dot as thousands separator and comma as decimal separator
      const expectedValue = new Intl.NumberFormat('de-DE').format(70.51);

      render(ProgressRootUpstreamHost, {
        scenario: 'value-only',
        value: 70.51,
        format: {
          style: 'decimal',
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        },
        locale: 'de-DE',
      });

      expect(screen.getByTestId('value')).toHaveTextContent(expectedValue);
    });
  });

  describe('server-side rendering', () => {
    it('formats with en-US until hydrated, then with the runtime locale', async () => {
      const format = { maximumFractionDigits: 1 };
      mockRuntimeLocale('de-DE');

      const result = await renderAndHydrate({
        component: ProgressRootUpstreamHost,
        props: {
          scenario: 'root-only',
          value: 1234.5,
          max: 2000,
          format,
        },
      });
      try {
        expect(result.ssrHtml).toContain(
          `aria-valuetext="${(1234.5).toLocaleString('en-US', format)}"`,
        );
        expect(screen.getByRole('progressbar').getAttribute('aria-valuetext')).toBe(
          (1234.5).toLocaleString('de-DE', format),
        );
      } finally {
        result.cleanup();
      }
    });
  });
});
