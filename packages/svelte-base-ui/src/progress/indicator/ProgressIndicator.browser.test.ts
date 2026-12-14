import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ProgressIndicatorUpstreamHost from './__fixtures__/ProgressIndicatorUpstreamHost.svelte';

describe('<Progress.Indicator /> (browser)', () => {
  describe('internal styles', () => {
    it('determinate', async () => {
      const screen = await render(ProgressIndicatorUpstreamHost, {
        value: 33,
        asSpan: true,
      });

      const indicator = screen.getByTestId('indicator').element() as HTMLElement;
      const computed = getComputedStyle(indicator);

      expect(computed.insetInlineStart).toBe('0px');
      expect(indicator.style.width).toBe('33%');
    });

    it('sets zero width when value is 0', async () => {
      const screen = await render(ProgressIndicatorUpstreamHost, {
        value: 0,
      });

      const indicator = screen.getByTestId('indicator').element() as HTMLElement;
      const computed = getComputedStyle(indicator);

      expect(computed.insetInlineStart).toBe('0px');
      expect(computed.width).toBe('0px');
    });

    it('indeterminate', async () => {
      const screen = await render(ProgressIndicatorUpstreamHost, {
        value: null,
      });

      const indicator = screen.getByTestId('indicator').element() as HTMLElement;

      expect(indicator.style.width).toBe('');
      expect(indicator.style.insetInlineStart).toBe('');
    });
  });
});
