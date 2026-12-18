import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Meter } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { renderAndHydrate } from '../../test/hydrate.js';
import MeterRootUpstreamHost from './__fixtures__/MeterRootUpstreamHost.svelte';

function mockRuntimeLocale(locale: string) {
  const NumberFormat = Intl.NumberFormat;
  const spy = vi
    .spyOn(Intl, 'NumberFormat')
    .mockImplementation(function MockNumberFormat(requestedLocale, options) {
      return new NumberFormat(requestedLocale ?? locale, options);
    });
  onTestFinished(() => spy.mockRestore());
}

describe('<Meter.Root />', () => {
  function formatPercent(value: number) {
    return value.toLocaleString(undefined, { style: 'percent' });
  }

  describeConformance(Meter.Root, () => ({
    refInstanceof: window.HTMLDivElement,
    componentProps: { value: 50 },
  }));

  describe('ARIA attributes', () => {
    it('sets the correct aria attributes', () => {
      render(MeterRootUpstreamHost, {
        scenario: 'aria-full',
        value: 30,
      });

      const meter = screen.getByRole('meter');

      expect(meter).toHaveAttribute('aria-valuenow', '30');
      expect(meter).toHaveAttribute('aria-valuemin', '0');
      expect(meter).toHaveAttribute('aria-valuemax', '100');
      expect(meter).toHaveAttribute('aria-valuetext', formatPercent(0.3));
      expect(meter.getAttribute('aria-labelledby')).toBe(
        screen.getByText('Battery Level').getAttribute('id'),
      );
    });

    it('defaults aria-valuetext to the localized formatted value, matching Meter.Value', () => {
      // German percent formatting inserts a narrow no-break space before `%`, so the localized
      // output differs from the raw `30%` string.
      const expected = new Intl.NumberFormat('de-DE', { style: 'percent' }).format(0.3);

      render(MeterRootUpstreamHost, {
        scenario: 'value-only',
        value: 30,
        locale: 'de-DE',
      });

      const meter = screen.getByRole('meter');
      expect(meter).toHaveAttribute('aria-valuetext', expected);
      expect(meter.getAttribute('aria-valuetext')).toBe(screen.getByTestId('value').textContent);
    });

    it('rounds the default aria-valuetext like the displayed value', () => {
      const expected = formatPercent(0.33333);

      render(MeterRootUpstreamHost, {
        scenario: 'value-only',
        value: 33.333,
      });

      const meter = screen.getByRole('meter');
      expect(meter).toHaveAttribute('aria-valuetext', expected);
      expect(meter.getAttribute('aria-valuetext')).toBe(screen.getByTestId('value').textContent);
    });

    it('refreshes aria-valuenow, aria-valuetext, the value text, and the indicator when value changes', async () => {
      const fiftyPercent = formatPercent(0.5);
      const seventySevenPercent = formatPercent(0.77);

      const { rerender } = render(MeterRootUpstreamHost, {
        scenario: 'value-and-indicator',
        value: 50,
      });
      const meter = screen.getByRole('meter');
      const value = screen.getByTestId('value');
      const indicator = screen.getByTestId('indicator');

      expect(meter).toHaveAttribute('aria-valuenow', '50');
      expect(meter).toHaveAttribute('aria-valuetext', fiftyPercent);
      expect(value.textContent).toBe(fiftyPercent);
      expect(indicator.style.width).toBe('50%');

      await rerender({
        scenario: 'value-and-indicator',
        value: 77,
      });

      expect(meter).toHaveAttribute('aria-valuenow', '77');
      expect(meter).toHaveAttribute('aria-valuetext', seventySevenPercent);
      expect(value.textContent).toBe(seventySevenPercent);
      expect(indicator.style.width).toBe('77%');
    });
  });

  describe('prop: getAriaValueText', () => {
    it('uses the returned text and receives the formatted and raw value', () => {
      const formatted = formatPercent(0.3);
      const getAriaValueText = vi.fn(
        (formattedValue: string, value: number) => `${value} of 100 (${formattedValue})`,
      );

      render(MeterRootUpstreamHost, {
        scenario: 'value-only',
        value: 30,
        getAriaValueText,
      });

      const meter = screen.getByRole('meter');
      expect(getAriaValueText).toHaveBeenCalledWith(formatted, 30);
      expect(meter).toHaveAttribute('aria-valuetext', `30 of 100 (${formatted})`);
      // getAriaValueText only affects the spoken text, not the visible value.
      expect(screen.getByTestId('value').textContent).toBe(formatted);
    });
  });

  describe('range', () => {
    it('formats the value as its position within a custom range and keeps the indicator in sync', () => {
      const expected = formatPercent(0.5);

      render(MeterRootUpstreamHost, {
        scenario: 'value-and-indicator',
        value: 0.5,
        min: 0,
        max: 1,
      });

      const meter = screen.getByRole('meter');
      expect(meter).toHaveAttribute('aria-valuenow', '0.5');
      expect(meter).toHaveAttribute('aria-valuetext', expected);
      expect(screen.getByTestId('value').textContent).toBe(expected);
      expect(screen.getByTestId('indicator').style.width).toBe('50%');
    });

    it('formats the value relative to a non-zero min', () => {
      const expected = formatPercent(0.5);

      render(MeterRootUpstreamHost, {
        scenario: 'value-only',
        value: 30,
        min: 20,
        max: 40,
      });

      expect(screen.getByRole('meter')).toHaveAttribute('aria-valuetext', expected);
      expect(screen.getByTestId('value').textContent).toBe(expected);
    });

    it('keeps range attributes, formatted text, and the indicator synchronized on rerender', async () => {
      const initialValue = formatPercent(0.5);
      const updatedValue = formatPercent(0.75);

      const { rerender } = render(MeterRootUpstreamHost, {
        scenario: 'value-and-indicator',
        value: 20,
        min: 10,
        max: 30,
      });

      const meter = screen.getByRole('meter');
      const value = screen.getByTestId('value');
      const indicator = screen.getByTestId('indicator');

      expect(meter).toHaveAttribute('aria-valuemin', '10');
      expect(meter).toHaveAttribute('aria-valuemax', '30');
      expect(meter).toHaveAttribute('aria-valuenow', '20');
      expect(meter).toHaveAttribute('aria-valuetext', initialValue);
      expect(value).toHaveTextContent(initialValue);
      expect(indicator.style.width).toBe('50%');

      await rerender({
        scenario: 'value-and-indicator',
        min: 20,
        max: 60,
        value: 50,
      });

      expect(meter).toHaveAttribute('aria-valuemin', '20');
      expect(meter).toHaveAttribute('aria-valuemax', '60');
      expect(meter).toHaveAttribute('aria-valuenow', '50');
      expect(meter).toHaveAttribute('aria-valuetext', updatedValue);
      expect(value).toHaveTextContent(updatedValue);
      expect(indicator.style.width).toBe('75%');
    });

    it.each([
      {
        label: 'value exceeds max',
        props: { value: 150 },
        ariaValueNow: '100',
        ariaValueText: formatPercent(1),
      },
      {
        label: 'value is below min',
        props: { value: -10 },
        ariaValueNow: '0',
        ariaValueText: formatPercent(0),
      },
      {
        label: 'min equals max',
        props: { value: 5, min: 5, max: 5 },
        ariaValueNow: '5',
        ariaValueText: formatPercent(0),
      },
      {
        label: 'value is NaN',
        props: { value: Number.NaN },
        ariaValueNow: '0',
        ariaValueText: formatPercent(0),
      },
    ] as const)(
      'normalizes aria attributes when $label',
      ({ props, ariaValueNow, ariaValueText }) => {
        render(MeterRootUpstreamHost, {
          scenario: 'root-only',
          ...props,
        });

        const meter = screen.getByRole('meter');
        expect(meter).toHaveAttribute('aria-valuenow', ariaValueNow);
        expect(meter).toHaveAttribute('aria-valuetext', ariaValueText);
      },
    );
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

      render(MeterRootUpstreamHost, {
        scenario: 'value-and-indicator',
        value: 30,
        format,
      });

      const value = screen.getByTestId('value');
      const meter = screen.getByRole('meter');
      expect(value.textContent).toBe(formatValue(30));
      expect(meter).toHaveAttribute('aria-valuetext', formatValue(30));
    });

    it('formats the clamped value while clamping range attributes and indicator width', () => {
      const format: Intl.NumberFormatOptions = {
        style: 'currency',
        currency: 'USD',
      };
      const expectedValue = new Intl.NumberFormat(undefined, format).format(100);
      const getAriaValueText = vi.fn(
        (formattedValue: string, rawValue: number) => `${formattedValue} (raw: ${rawValue})`,
      );

      render(MeterRootUpstreamHost, {
        scenario: 'value-and-indicator',
        value: 150,
        format,
        getAriaValueText,
      });

      const meter = screen.getByRole('meter');
      expect(screen.getByTestId('value').textContent).toBe(expectedValue);
      expect(meter).toHaveAttribute('aria-valuenow', '100');
      expect(getAriaValueText).toHaveBeenLastCalledWith(expectedValue, 150);
      expect(meter).toHaveAttribute('aria-valuetext', `${expectedValue} (raw: 150)`);
      expect(screen.getByTestId('indicator').style.width).toBe('100%');
    });
  });

  describe('prop: locale', () => {
    it('sets the locale when formatting the value', () => {
      // In German locale, numbers use dot as thousands separator and comma as decimal separator
      const expectedValue = new Intl.NumberFormat('de-DE').format(86.49);

      render(MeterRootUpstreamHost, {
        scenario: 'value-only',
        value: 86.49,
        format: {
          style: 'decimal',
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        },
        locale: 'de-DE',
      });

      expect(screen.getByTestId('value').textContent).toBe(expectedValue);
    });
  });

  describe('server-side rendering', () => {
    it('formats with en-US until hydrated, then with the runtime locale', async () => {
      const format = { maximumFractionDigits: 1 };
      mockRuntimeLocale('de-DE');

      const result = await renderAndHydrate({
        component: MeterRootUpstreamHost,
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
        expect(screen.getByRole('meter').getAttribute('aria-valuetext')).toBe(
          (1234.5).toLocaleString('de-DE', format),
        );
      } finally {
        result.cleanup();
      }
    });
  });
});
