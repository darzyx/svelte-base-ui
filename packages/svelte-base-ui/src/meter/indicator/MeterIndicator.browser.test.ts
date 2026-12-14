import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import MeterIndicatorUpstreamHost from './__fixtures__/MeterIndicatorUpstreamHost.svelte';

describe('<Meter.Indicator /> (browser)', () => {
  describe('internal styles', () => {
    it('sets positioning styles', async () => {
      const screen = await render(MeterIndicatorUpstreamHost, {
        value: 33,
        rootStyle: { width: '100px' },
      });

      const indicator = screen.getByTestId('indicator').element() as HTMLElement;
      const computed = getComputedStyle(indicator);

      expect(computed.left).toBe('0px');
      expect(computed.width).toBe('33px');
    });

    it('sets zero width when value is 0', async () => {
      const screen = await render(MeterIndicatorUpstreamHost, {
        value: 0,
        rootStyle: { width: '100px' },
      });

      const indicator = screen.getByTestId('indicator').element() as HTMLElement;
      const computed = getComputedStyle(indicator);

      expect(computed.insetInlineStart).toBe('0px');
      expect(computed.width).toBe('0px');
    });
  });
});
