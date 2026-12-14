import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Meter } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import MeterIndicatorUpstreamHost from './__fixtures__/MeterIndicatorUpstreamHost.svelte';

describe('<Meter.Indicator />', () => {
  describeConformance(Meter.Indicator, () => ({
    wrapper: Meter.Root,
    wrapperProps: { value: 30 },
    refInstanceof: window.HTMLDivElement,
  }));

  describe('value bounds', () => {
    it('clamps the width to 100% when the value exceeds max', () => {
      render(MeterIndicatorUpstreamHost, { value: 150 });

      expect(screen.getByTestId('indicator').style.width).toBe('100%');
    });

    it('clamps the width to 0% when the value is below min', () => {
      render(MeterIndicatorUpstreamHost, { value: -10 });

      expect(screen.getByTestId('indicator').style.width).toBe('0%');
    });

    it('produces a finite width when min equals max', () => {
      render(MeterIndicatorUpstreamHost, { value: 5, min: 5, max: 5 });

      expect(screen.getByTestId('indicator').style.width).toBe('0%');
    });
  });
});
