import { describe, expect, it } from 'vitest';
import { NumberField } from './index.js';
import { parseNumber } from './parse.js';
import { describeConformance } from '../test/describeConformance.js';

describe('<NumberField />', () => {
  describeConformance(NumberField.Root, () => ({
    refInstanceof: HTMLDivElement,
  }));

  it('parses localized, Arabic-Indic, fullwidth, currency, percent, and permille numbers', () => {
    expect(parseNumber('1,234.56', 'en-US')).toBe(1234.56);
    expect(parseNumber('1.234,56', 'de-DE')).toBe(1234.56);
    expect(parseNumber('١٢٣٤', 'ar-EG')).toBe(1234);
    expect(parseNumber('１２３', 'ja-JP')).toBe(123);
    expect(parseNumber('50%', 'en-US', { style: 'percent' })).toBe(0.5);
    expect(parseNumber('25‰', 'en-US')).toBe(0.025);
    expect(parseNumber('$42.50', 'en-US', { style: 'currency', currency: 'USD' })).toBe(42.5);
    expect(parseNumber('', 'en-US')).toBeNull();
  });
});
