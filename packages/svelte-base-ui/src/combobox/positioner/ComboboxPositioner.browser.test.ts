import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PositionerHost from './__fixtures__/PositionerHost.svelte';

describe('<Combobox.Positioner /> (browser)', () => {
  it('keeps the popup on the preferred side when its capped height fits below tall content', async () => {
    await render(PositionerHost, { mode: 'capped-height' });

    await vi.waitFor(() => {
      const pos = document.querySelector('[data-testid="positioner"]');
      expect(pos?.getAttribute('data-side')).toBe('bottom');
    });
  });

  describe('default anchor', () => {
    it('uses the input when input group is absent', async () => {
      const triggerWidth = 240;
      let anchorWidth = 0;
      let inputEl: HTMLElement | null = null;

      await render(PositionerHost, {
        mode: 'anchor-input',
        onAnchorWidth: (w: number) => {
          anchorWidth = w;
        },
        onInputEl: (el: HTMLElement | null) => {
          inputEl = el;
        },
      });

      await vi.waitFor(() => {
        expect(inputEl).not.toBe(null);
        expect(anchorWidth).toBeCloseTo(inputEl!.getBoundingClientRect().width, 0);
      });
      expect(anchorWidth).not.toBeCloseTo(triggerWidth, 0);
    });

    it('uses the input group when present', async () => {
      const inputGroupWidth = 240;
      let anchorWidth = 0;

      await render(PositionerHost, {
        mode: 'anchor-input-group',
        onAnchorWidth: (w: number) => {
          anchorWidth = w;
        },
      });

      await vi.waitFor(() => {
        expect(anchorWidth).toBeCloseTo(inputGroupWidth, 0);
      });
    });
  });
});
